import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import {
  addFavouriteColor,
  addFavouritePattern,
  getFavourites,
  removeFavouriteColor,
  removeFavouritePattern,
} from './favourites.controller';
import { favouriteColorParamsSchema, favouritePatternParamsSchema } from './favourites.schema';

export const favouritesRouter = Router();

favouritesRouter.use(authenticate);

favouritesRouter.get('/', getFavourites);
favouritesRouter.post(
  '/colors/:id',
  validate({ params: favouriteColorParamsSchema }),
  addFavouriteColor,
);
favouritesRouter.delete(
  '/colors/:id',
  validate({ params: favouriteColorParamsSchema }),
  removeFavouriteColor,
);
favouritesRouter.post(
  '/patterns/:id',
  validate({ params: favouritePatternParamsSchema }),
  addFavouritePattern,
);
favouritesRouter.delete(
  '/patterns/:id',
  validate({ params: favouritePatternParamsSchema }),
  removeFavouritePattern,
);
