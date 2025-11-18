from pymongo import MongoClient

connection_string = "mongodb+srv://praveenkaruppusamygithub_db_user:Praveen0132@attendanceappcluster.couaczu.mongodb.net/attendanceapp_db?retryWrites=true&w=majority"

print("Exploring MongoDB database structure...")

try:
    client = MongoClient(connection_string, connectTimeoutMS=10000, serverSelectionTimeoutMS=10000)
    client.admin.command('ping')
    print("✓ MongoDB connection successful!")
    
    # List all databases
    print("\n=== ALL DATABASES ===")
    databases = client.list_database_names()
    for db_name in databases:
        print(f"- {db_name}")
    
    # Use the main database
    db = client["attendanceapp_db"]
    print(f"\n=== COLLECTIONS IN attendanceapp_db ===")
    collections = db.list_collection_names()
    for collection_name in collections:
        print(f"- {collection_name}")
    
    # Explore each collection
    for collection_name in collections:
        print(f"\n=== DATA IN {collection_name} ===")
        collection = db[collection_name]
        
        # Get sample documents
        sample_docs = list(collection.find().limit(3))
        
        if sample_docs:
            print(f"First {len(sample_docs)} documents:")
            for i, doc in enumerate(sample_docs):
                print(f"Document {i+1}:")
                for key, value in doc.items():
                    if key != '_id' or isinstance(value, (str, int, float, list, dict)):
                        print(f"  {key}: {value}")
                print()
        else:
            print("No documents found")
    
    client.close()
    
except Exception as e:
    print(f"Error: {e}")