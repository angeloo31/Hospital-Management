import { Response } from 'express';
import User, { Role, Medecin, Secretaire, Infirmier } from '../models/User';
import { AuthRequest } from '../middlewares/authMiddleware';
import logger from '../config/logger';

export const getPendingUsers = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const users = await User.find({ isActive: false }).select('-password');
        logger.info(`Fetching pending users for Admin ${req.user?.email}. Found: ${users.length}`);
        res.json({ users });
    } catch (error) {
        logger.error('Get pending users error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des comptes en attente' });
    }
};

export const getAllUsers = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const users = await User.find().select('-password');
        logger.info(`Fetching all users for Admin ${req.user?.email}. Found: ${users.length}`);
        res.json({ users });
    } catch (error) {
        logger.error('Get all users error:', error);
        res.status(500).json({ message: 'Erreur lors de la récupération des utilisateurs' });
    }
};

export const approveUser = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const user = await User.findByIdAndUpdate(id, { $set: { isActive: true } }, { new: true }).select('-password');

        if (!user) {
            res.status(404).json({ message: 'Utilisateur introuvable' });
            return;
        }

        res.json({ user, message: 'Compte validé avec succès' });
        logger.info(`Admin ${req.user?.email} approved user ${user.email}`);
    } catch (error) {
        res.status(500).json({ message: 'Erreur lors de la validation du compte' });
    }
};

export const updateUserRole = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (!Object.values(Role).includes(role)) {
            res.status(400).json({ message: 'Rôle invalide' });
            return;
        }

        const user = await User.findById(id);
        if (!user) {
            res.status(404).json({ message: 'Utilisateur introuvable' });
            return;
        }

        // Changing roles in Mongoose discriminators is tricky. 
        // Usually it requires updating the discriminator key directly if it's the same base model.
        // In our case, the base model is 'User' and disc key is 'userType'.

        user.role = role;
        // We might need to handle specific fields if common fields differ, 
        // but for now we just change the role enum. 
        // Note: Mongoose might not change the __t (or userType) automatically this way.

        await User.findByIdAndUpdate(id, { $set: { role, userType: role === Role.MEDECIN ? 'Medecin' : role === Role.SECRETAIRE ? 'Secretaire' : role === Role.INFIRMIER ? 'Infirmier' : undefined } });

        const updated = await User.findById(id).select('-password');

        res.json({ user: updated, message: 'Rôle mis à jour' });
    } catch (error) {
        logger.error('Update role error:', error);
        res.status(500).json({ message: 'Erreur lors de la mise à jour du rôle' });
    }
};

export const terminateUser = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const user = await User.findByIdAndUpdate(id, { $set: { isActive: false } }, { new: true }).select('-password');

        if (!user) {
            res.status(404).json({ message: 'Utilisateur introuvable' });
            return;
        }

        res.json({ user, message: 'Compte désactivé' });
        logger.info(`Admin ${req.user?.email} deactivated user ${user.email}`);
    } catch (error) {
        res.status(500).json({ message: 'Erreur lors de la désactivation du compte' });
    }
};
