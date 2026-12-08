import { Schema, model } from 'mongoose';

const toJSON = {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: Record<string, unknown>) => {
    delete ret._id;
    return ret;
  },
};

const userSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  { timestamps: true, toJSON },
);

const movieSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    releaseYear: { type: Number, required: true },
    genres: { type: [String], default: [] },
    director: { type: String, required: true, trim: true },
    actors: { type: [String], default: [] },
    description: { type: String, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, toJSON },
);
movieSchema.index({ title: 1 });

const reviewSchema = new Schema(
  {
    movieId: { type: Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 10 },
    text: { type: String, default: '' },
  },
  { timestamps: true, toJSON },
);
// One review per user per movie
reviewSchema.index({ movieId: 1, userId: 1 }, { unique: true });

export const UserModel = model('User', userSchema);
export const MovieModel = model('Movie', movieSchema);
export const ReviewModel = model('Review', reviewSchema);
