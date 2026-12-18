
import mongoose, { Schema, Document } from 'mongoose';

export interface IConversation extends Document {
    participants: mongoose.Types.ObjectId[];
    pairKey: string;
    lastMessage?: mongoose.Types.ObjectId;
    lastMessageAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
    {
        participants: {
            type: [
                {
                    type: Schema.Types.ObjectId,
                    ref: 'User',
                },
            ],
            required: true,
            validate: {
                validator: (value: mongoose.Types.ObjectId[]) =>
                    value.length === 2 &&
                    value[0].toString() !== value[1].toString(),
                message: 'A conversation must have exactly two different participants.',
            },
        },

        // Stable key for one-to-one conversation uniqueness.
        pairKey: {
            type: String,
            required: true,
            unique: true,
        },

        lastMessage: {
            type: Schema.Types.ObjectId,
            ref: 'Message',
            default: null,
        },

        lastMessageAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

const Conversation = mongoose.model<IConversation>(
    'Conversation',
    conversationSchema
);

export default Conversation;
