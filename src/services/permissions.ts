import { AppError } from '../errors/AppError';
import { Role } from '../models/types';

export interface Actor {
  id: string;
  role: Role;
}

/** Only the owner of a resource or an admin may change or delete it. */
export const assertOwnerOrAdmin = (actor: Actor, ownerId: string) => {
  if (actor.role !== 'admin' && actor.id !== ownerId) throw AppError.forbidden();
};
