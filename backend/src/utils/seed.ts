import 'dotenv/config';
import mongoose from 'mongoose';
import User, { Role } from '../models/User';
import Patient from '../models/Patient';
import RendezVous, { RdvStatus } from '../models/RendezVous';
import { hashPassword } from './password';
import logger from '../config/logger';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hospital_rdv';

const seed = async () => {
  await mongoose.connect(MONGODB_URI);
  logger.info('Connected to MongoDB for seeding...');

  // Clear existing data
  await User.deleteMany({});
  await Patient.deleteMany({});
  await RendezVous.deleteMany({});
  logger.info('Cleared existing seed data');

  // Create users
  const hashedPw = await hashPassword('Password123!');

  const senior = await User.create({
    email: 'senior@hospital.fr',
    password: hashedPw,
    firstName: 'Docteur',
    lastName: 'Martin',
    role: Role.SENIOR,
    phone: '+33 1 23 45 67 89',
    isActive: true,
  });

  const junior = await User.create({
    email: 'junior@hospital.fr',
    password: hashedPw,
    firstName: 'Docteur',
    lastName: 'Dubois',
    role: Role.JUNIOR,
    phone: '+33 1 23 45 67 90',
    isActive: true,
  });

  const secretaire = await User.create({
    email: 'secretaire@hospital.fr',
    password: hashedPw,
    firstName: 'Marie',
    lastName: 'Lefebvre',
    role: Role.SECRETAIRE,
    phone: '+33 1 23 45 67 91',
    isActive: true,
  });

  logger.info('✅ Users created');

  // Create patients
  const patients = await Patient.create([
    {
      firstName: 'Jean',
      lastName: 'Dupont',
      birthDate: new Date('1980-05-15'),
      phone: '+33 6 12 34 56 78',
      email: 'jean.dupont@email.fr',
      gender: 'M',
      bloodGroup: 'A+',
      address: '12 Rue de la Paix, 75001 Paris',
      createdBy: secretaire._id,
    },
    {
      firstName: 'Marie',
      lastName: 'Bernard',
      birthDate: new Date('1990-11-22'),
      phone: '+33 6 98 76 54 32',
      email: 'marie.bernard@email.fr',
      gender: 'F',
      bloodGroup: 'O-',
      address: '45 Avenue des Fleurs, 69001 Lyon',
      createdBy: secretaire._id,
    },
    {
      firstName: 'Pierre',
      lastName: 'Moreau',
      birthDate: new Date('1965-03-08'),
      phone: '+33 6 11 22 33 44',
      gender: 'M',
      bloodGroup: 'B+',
      address: '8 Rue Victor Hugo, 13001 Marseille',
      createdBy: senior._id,
    },
    {
      firstName: 'Sophie',
      lastName: 'Petit',
      birthDate: new Date('1975-07-30'),
      phone: '+33 6 55 66 77 88',
      email: 'sophie.petit@email.fr',
      gender: 'F',
      bloodGroup: 'AB+',
      address: '23 Boulevard du Temple, 75003 Paris',
      createdBy: junior._id,
    },
  ]);

  logger.info('✅ Patients created');

  // Create some RDVs
  const today = new Date();
  today.setHours(9, 0, 0, 0);

  const rdvs = [];
  for (let i = 0; i < 4; i++) {
    const rdvDate = new Date(today);
    rdvDate.setHours(9 + i * 2, 0, 0, 0);

    rdvs.push({
      patient: patients[i % patients.length]._id,
      medecin: i % 2 === 0 ? senior._id : junior._id,
      dateTime: rdvDate,
      duration: 30,
      motif: ['Consultation de routine', 'Suivi de traitement', 'Urgence cardiaque', 'Bilan de santé'][i],
      status: [RdvStatus.PLANIFIE, RdvStatus.CONFIRME, RdvStatus.EN_COURS, RdvStatus.PLANIFIE][i],
      createdBy: secretaire._id,
    });
  }

  // Future RDVs
  for (let i = 0; i < 3; i++) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + i + 1);
    futureDate.setHours(10 + i, 0, 0, 0);
    rdvs.push({
      patient: patients[i % patients.length]._id,
      medecin: i % 2 === 0 ? senior._id : junior._id,
      dateTime: futureDate,
      duration: 30,
      motif: ['Contrôle post-opératoire', 'Consultation générale', 'Prescription médicaments'][i],
      status: RdvStatus.PLANIFIE,
      createdBy: secretaire._id,
    });
  }

  await RendezVous.create(rdvs);
  logger.info('✅ RendezVous created');

  logger.info('\n🏥 ===== SEED COMPLETE =====');
  logger.info('Test credentials (all passwords: Password123!):');
  logger.info('  SENIOR     → senior@hospital.fr');
  logger.info('  JUNIOR     → junior@hospital.fr');
  logger.info('  SECRETAIRE → secretaire@hospital.fr');
  logger.info('===========================\n');

  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  logger.error('Seed error:', err);
  process.exit(1);
});
