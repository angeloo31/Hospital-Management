import 'dotenv/config';
import mongoose from 'mongoose';
import { z } from 'zod';
import OnCallSchedule from '../models/OnCallSchedule';
import User from '../models/User';
import { normalizeDate } from '../services/appointmentService';

const entrySchema = z.object({
  doctorId:            z.string().min(1),
  doctorName:          z.string().optional(),
  startTime:           z.string().regex(/^\d{2}:\d{2}$/),
  endTime:             z.string().regex(/^\d{2}:\d{2}$/),
  slotDurationMinutes: z.number().int().min(5).max(120).default(30),
  maxAppointments:     z.number().int().optional(),
});

const scheduleSchema = z.object({
  date:        z.string().optional(),
  startDate:   z.string().optional(),
  endDate:     z.string().optional(),
  daysOfWeek:  z.array(z.number().int().min(0).max(6)).optional(),
  entries:     z.array(entrySchema).min(1),
  notes:       z.string().optional(),
  isPublished: z.boolean().default(false),
});

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hospital_rdv';

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to DB');

  const admin = await User.findOne({ role: 'ADMIN' });
  const doctor = await User.findOne({ role: 'MEDECIN' });

  if (!admin || !doctor) {
    console.error('Seed users not found.');
    process.exit(1);
  }

  // Exact payload sent by frontend for Wednesday/Thursday
  const payload = {
    startDate: '2026-05-21',
    endDate: '2026-05-21',
    entries: [
      {
        doctorId: doctor._id,
        startTime: '08:00',
        endTime: '17:00',
        slotDurationMinutes: 30
      }
    ],
    notes: 'Urgences',
    isPublished: false
  };

  console.log('Validating payload with Zod...');
  const result = scheduleSchema.safeParse(payload);
  if (!result.success) {
    console.error('Zod Validation FAILED:', result.error.format());
    process.exit(1);
  }
  console.log('Zod Validation PASSED');

  const { date, startDate, endDate, daysOfWeek, entries, notes, isPublished } = result.data;
  const start = normalizeDate(new Date(startDate || date!));
  const end = endDate ? normalizeDate(new Date(endDate)) : start;

  console.log('Date range:', start, 'to', end);

  const targetDates: Date[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (!daysOfWeek || daysOfWeek.length === 0 || daysOfWeek.includes(d.getDay())) {
      targetDates.push(new Date(d));
    }
  }

  console.log('Target dates:', targetDates);

  const processedEntries = entries.map(e => {
    const [sh, sm] = e.startTime.split(':').map(Number);
    const [eh, em] = e.endTime.split(':').map(Number);
    const totalMin = (eh * 60 + em) - (sh * 60 + sm);
    return {
      ...e,
      maxAppointments: e.maxAppointments ?? Math.floor(totalMin / e.slotDurationMinutes),
    };
  });

  try {
    for (const normalDate of targetDates) {
      console.log('Upserting for date:', normalDate);
      const schedule = await OnCallSchedule.findOneAndUpdate(
        { date: normalDate },
        {
          $set: {
            entries:     processedEntries,
            notes,
            isPublished,
            updatedBy:   admin._id,
          },
          $setOnInsert: { createdBy: admin._id },
        },
        { upsert: true, new: true }
      );
      console.log('Successfully saved schedule:', schedule);
    }
  } catch (err) {
    console.error('MongoDB Upsert FAILED with error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

run();
