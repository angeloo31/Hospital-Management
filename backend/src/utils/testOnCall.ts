import 'dotenv/config';
import mongoose from 'mongoose';
import OnCallSchedule from '../models/OnCallSchedule';
import User from '../models/User';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hospital_rdv';

async function test() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const admin = await User.findOne({ role: 'ADMIN' });
  const doctor = await User.findOne({ role: 'MEDECIN' });

  if (!admin || !doctor) {
    console.error('Admin or Doctor not found. Seed database first.');
    process.exit(1);
  }

  console.log('Admin:', admin._id);
  console.log('Doctor:', doctor._id);

  try {
    const normalDate = new Date();
    normalDate.setHours(0, 0, 0, 0);

    const processedEntries = [{
      doctorId: doctor._id,
      startTime: '08:00',
      endTime: '17:00',
      slotDurationMinutes: 30,
      maxAppointments: 18
    }];

    const schedule = await OnCallSchedule.findOneAndUpdate(
      { date: normalDate },
      {
        $set: {
          entries:     processedEntries,
          notes: 'Test notes',
          isPublished: false,
          updatedBy:   admin._id,
        },
        $setOnInsert: { createdBy: admin._id },
      },
      { upsert: true, new: true }
    );

    console.log('Successfully saved schedule:', schedule);
  } catch (err) {
    console.error('Error saving schedule:', err);
  } finally {
    await mongoose.disconnect();
  }
}

test();
