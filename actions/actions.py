from typing import Any, Text, Dict, List
from rasa_sdk import Action, Tracker
from rasa_sdk.executor import CollectingDispatcher
from pymongo import MongoClient
from bson.objectid import ObjectId
import ssl
import certifi
import urllib.parse
from datetime import datetime

# URL encode the password to handle special characters
password = "Praveen0132"
encoded_password = urllib.parse.quote_plus(password)

# Connect to MongoDB with proper SSL configuration
connection_string = f"mongodb+srv://praveenkaruppusamygithub_db_user:{encoded_password}@attendanceappcluster.couaczu.mongodb.net/attendanceapp_db?retryWrites=true&w=majority"

# Global variable to store database connection
db = None

def init_database_connection():
    """Initialize MongoDB connection with proper error handling"""
    global db
    try:
        # Create MongoDB client with SSL configuration
        client = MongoClient(
            connection_string,
            tls=True,
            tlsCAFile=certifi.where(),
            tlsAllowInvalidCertificates=False,
            connectTimeoutMS=30000,
            socketTimeoutMS=30000,
            serverSelectionTimeoutMS=30000,
            retryWrites=True,
            w='majority'
        )
        
        # Test the connection
        client.admin.command('ping')
        db = client["attendanceapp_db"]
        print(f"{datetime.now()}: MongoDB connection successfully established")
        return True
        
    except Exception as e:
        print(f"{datetime.now()}: MongoDB connection failed: {e}")
        db = None
        return False

# Initialize the database connection when the module is loaded
init_database_connection()

class ActionFetchAttendance(Action):
    def name(self) -> Text:
        return "action_fetch_attendance"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:

        # Try to reconnect if database connection is lost
        if db is None:
            if not init_database_connection():
                dispatcher.utter_message(
                    text="Database connection unavailable. Please try again later or contact support."
                )
                return []

        # Extract student name from slots or message text
        student_name = tracker.get_slot("student_name")
        class_name = tracker.get_slot("class_name")
        
        # If student_name slot is empty, try to extract from message
        if not student_name:
            message_text = tracker.latest_message.get('text', '')
            # Simple extraction logic - you might want to enhance this with NLP
            if 'attendance' in message_text.lower():
                # Remove common words to extract potential name
                words = message_text.split()
                name_words = []
                for word in words:
                    lower_word = word.lower()
                    if lower_word not in ['attendance', 'of', 'for', 'get', 'show', 
                                         'what', 'is', 'the', 'my', 'check']:
                        name_words.append(word)
                student_name = ' '.join(name_words).strip()
                
        if not student_name:
            dispatcher.utter_message(
                text="I need to know which student's attendance you're asking about. "
                     "Please specify a name like 'Praveen' or 'Sudha'."
            )
            return []

        try:
            # Get collections
            users_collection = db["users"]
            attendances_collection = db["attendances"]
            classes_collection = db["classes"]

            # Clean the student_name by stripping spaces
            clean_name = student_name.strip()
            
            # First try exact match
            student_query = {"name": clean_name, "role": "student"}
            student = users_collection.find_one(student_query)

            if not student:
                # If exact match fails, try case-insensitive exact match
                student_query = {
                    "name": {"$regex": f"^{clean_name}$", "$options": "i"},
                    "role": "student"
                }
                student = users_collection.find_one(student_query)

            if not student:
                # If still not found, try broader regex search
                student_query = {
                    "name": {"$regex": f".*{clean_name}.*", "$options": "i"},
                    "role": "student"
                }
                student = users_collection.find_one(student_query)
                
                if not student:
                    # Try without role filter as last resort
                    student_query = {"name": {"$regex": f".*{clean_name}.*", "$options": "i"}}
                    student = users_collection.find_one(student_query)
                    
                    if not student:
                        # Get list of available students for better UX
                        all_students = list(users_collection.find({"role": "student"}))
                        student_names = [s.get("name", "").strip() for s in all_students if s.get("name")]
                        
                        if student_names:
                            response = f"No student found with name '{student_name}'. Available students: {', '.join(student_names)}"
                        else:
                            response = f"No student found with name '{student_name}' and no students found in the database."
                        
                        dispatcher.utter_message(text=response)
                        return []

            student_id = student["_id"]
            actual_student_name = student.get("name", "").strip()

            # Build query based on whether class_name is provided
            if class_name:
                # Find class by name
                class_query = {"name": {"$regex": class_name, "$options": "i"}}
                class_obj = classes_collection.find_one(class_query)
                
                if not class_obj:
                    # Get list of available classes
                    all_classes = list(classes_collection.find())
                    class_names = [c.get("name", "").strip() for c in all_classes if c.get("name")]
                    
                    if class_names:
                        response = f"No class found with name '{class_name}'. Available classes: {', '.join(class_names)}"
                    else:
                        response = f"No class found with name '{class_name}' and no classes found in the database."
                    
                    dispatcher.utter_message(text=response)
                    return []
                
                class_id = class_obj["_id"]
                attendance_query = {"student": student_id, "class": class_id}
                message_prefix = f"Attendance of {actual_student_name} in {class_obj['name']}"
            else:
                # Get all attendance records for this student
                attendance_query = {"student": student_id}
                message_prefix = f"Attendance of {actual_student_name}"

            # Fetch attendance records
            attendance_records = list(attendances_collection.find(attendance_query))
            
            if not attendance_records:
                dispatcher.utter_message(
                    text=f"No attendance records found for {actual_student_name}" + 
                         (f" in {class_name}" if class_name else "")
                )
                return []

            # Count present/absent
            present_count = sum(1 for record in attendance_records if record.get("status") == "present")
            total_count = len(attendance_records)
            attendance_percentage = (present_count / total_count * 100) if total_count > 0 else 0

            # Get class details for each record
            class_details = {}
            for record in attendance_records:
                class_id = record["class"]
                if class_id not in class_details:
                    class_obj = classes_collection.find_one({"_id": class_id})
                    class_details[class_id] = class_obj["name"] if class_obj else "Unknown Class"

            if class_name:
                # Single class response
                response = f"{message_prefix}:\n"
                response += f"Total classes: {total_count}\n"
                response += f"Present: {present_count}\n"
                response += f"Absent: {total_count - present_count}\n"
                response += f"Attendance Percentage: {attendance_percentage:.1f}%"
            else:
                # Multiple classes response
                response = f"{message_prefix} across all classes:\n"
                response += f"Total classes attended: {total_count}\n"
                response += f"Present: {present_count}\n"
                response += f"Absent: {total_count - present_count}\n"
                response += f"Overall Attendance: {attendance_percentage:.1f}%\n\n"
                response += "Breakdown by class:\n"
                
                # Group by class
                class_attendance = {}
                for record in attendance_records:
                    class_id = record["class"]
                    if class_id not in class_attendance:
                        class_attendance[class_id] = {"total": 0, "present": 0}
                    class_attendance[class_id]["total"] += 1
                    if record.get("status") == "present":
                        class_attendance[class_id]["present"] += 1
                
                for class_id, stats in class_attendance.items():
                    class_name = class_details.get(class_id, "Unknown Class")
                    class_percentage = (stats["present"] / stats["total"] * 100) if stats["total"] > 0 else 0
                    response += f"- {class_name}: {class_percentage:.1f}% ({stats['present']}/{stats['total']})\n"

            dispatcher.utter_message(text=response)

        except Exception as e:
            error_msg = f"Sorry, I encountered an error while fetching attendance data: {str(e)}"
            dispatcher.utter_message(text=error_msg)
            print(f"Error details: {e}")
            import traceback
            traceback.print_exc()

        return []


class ActionCheckDatabaseConnection(Action):
    """Action to check database connection status"""
    
    def name(self) -> Text:
        return "action_check_database_connection"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:
        
        if db is not None:
            try:
                # Test the connection
                db.client.admin.command('ping')
                dispatcher.utter_message(text="Database connection is active and working properly!")
            except Exception as e:
                dispatcher.utter_message(
                    text=f"Database connection appears to be lost. Error: {str(e)}"
                )
        else:
            if init_database_connection():
                dispatcher.utter_message(text="Database connection has been reestablished!")
            else:
                dispatcher.utter_message(
                    text="Unable to connect to the database. Please check your internet connection or contact support."
                )
        
        return []