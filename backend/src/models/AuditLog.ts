import mongoose, { Document, Schema } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export interface IAuditLog extends Document<string> {
    _id: string;
    action: string;
    collectionName: string;
    horodatage: Date;
    userId: string;
    details: string;
    severity: 'INFO' | 'WARNING' | 'CRITICAL';
}

const AuditLogSchema = new Schema<IAuditLog>(
    {
        _id: { type: String, default: () => uuidv4() },
        action: { type: String, required: true },
        collectionName: { type: String, required: true },
        horodatage: { type: Date, default: Date.now },
        userId: { type: String, ref: 'User', required: true },
        details: { type: String, required: true },
        severity: {
            type: String,
            enum: ['INFO', 'WARNING', 'CRITICAL'],
            default: 'INFO',
        },
    },
    {
        timestamps: false,
        _id: false,
    }
);

const AuditLog = mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
export default AuditLog;
