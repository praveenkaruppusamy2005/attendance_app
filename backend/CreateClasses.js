const mongoose = require('mongoose');
const Class = require('./models/Class');
const User = require('./models/User');

const createClasses = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb+srv://praveenkaruppusamygithub_db_user:Praveen0132@attendanceappcluster.couaczu.mongodb.net/?retryWrites=true&w=majority&appName=attendanceAppCluster', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Find the teacher
    const teacher = await User.findOne({ email: "sudha@skcet.ac.in" });
    if (!teacher) {
      console.log('Teacher not found');
      return;
    }

    console.log('Found teacher:', teacher.name);

    // Create classes
    const classes = [
      { name: "Class 10A", subject: "Mathematics", department: "Science", year: 10, section: "A", pin: "1234", teacher: teacher._id },
      { name: "Class 10B", subject: "Science", department: "Science", year: 10, section: "B", pin: "5678", teacher: teacher._id },
      { name: "Class 11A", subject: "Physics", department: "Science", year: 11, section: "A", pin: "9012", teacher: teacher._id },
      { name: "Class 11B", subject: "Chemistry", department: "Science", year: 11, section: "B", pin: "3456", teacher: teacher._id },
      { name: "Class 12A", subject: "Biology", department: "Science", year: 12, section: "A", pin: "7890", teacher: teacher._id },
    ];

    for (const classData of classes) {
      const existingClass = await Class.findOne({ name: classData.name });
      if (!existingClass) {
        const newClass = new Class(classData);
        await newClass.save();
        console.log(`Created class: ${classData.name}`);
      } else {
        console.log(`Class already exists: ${classData.name}`);
      }
    }

    console.log('Class creation complete');
    mongoose.connection.close();
  } catch (error) {
    console.error('Error:', error);
  }
};

createClasses();