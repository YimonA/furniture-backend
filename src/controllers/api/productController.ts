import { Request, Response, NextFunction } from "express";
import { query, body, validationResult, param } from "express-validator";

import { errorCode } from "../../../config/errorCode";
import { authorise } from "../../utils/authorise";
import { getUserById, updateUser } from "../../services/authService";
import { checkUserIfNotExist } from "../../utils/auth";
import { createError } from "../../utils/error";
import { checkModelIfExist, checkUploadFile } from "../../utils/check";
import { getOrSetCache } from "../../utils/cache";
import {
  getCategoriesList,
  getProductsList,
  getProductWithRelations,
  getTypesList,
} from "../../services/productService";
import {
  addProductToFavourite,
  removeProductFromFavourite,
} from "../../services/userService";
import cacheQueue from "../../jobs/queues/cacheQueue";

interface CustomRequest extends Request {
  userId?: number;
}

export const getProduct = [
  param("id", "product Id is required.").isInt({ gt: 0 }),
  async (req: CustomRequest, res: Response, next: NextFunction) => {
    const errors = validationResult(req).array({ onlyFirstError: true });
    if (errors.length > 0) {
      return next(createError(errors[0].msg, 400, errorCode.invalid));
    }
    const productId = req.params.id;
    const userId = req.userId;
    const user = await getUserById(userId!);
    checkUserIfNotExist(user);

    // const post = await getPostWithRelations(+postId);
    const cacheKey = `products:${JSON.stringify(productId)}`;
    const product = await getOrSetCache(cacheKey, async () => {
      return await getProductWithRelations(+productId,user!.id);
    });

    checkModelIfExist(product);
    res.status(200).json({ message: "ok", product });
  },
];

// cursor based pagination
export const getProductsByPagination = [
  query("cursor", "Cursor must be product Id").isInt({ gt: 0 }).optional(),
  query("limit", "limit number must be unsigned integer")
    .isInt({ gt: 3 })
    .optional(),
  async (req: CustomRequest, res: Response, next: NextFunction) => {
    const errors = validationResult(req).array({ onlyFirstError: true });
    if (errors.length > 0) {
      // console.log({errors:errors[0].msg})
      return next(createError(errors[0].msg, 400, errorCode.invalid));
    }
    const lastCursor = req.query.cursor;
    const limit = req.query.limit || 5;
    const category = req.query.category;
    const type = req.query.type;

    const userId = req.userId;
    const user = await getUserById(userId!);
    checkUserIfNotExist(user);

    let categoryList: Number[] = [];
    let typeList: Number[] = [];

    if (category) {
      categoryList = category
        .toString()
        .split(",")
        .map((c) => +c)
        .filter((c) => c > 0);
    }
    console.log("categoryList-------", categoryList);
    if (type) {
      typeList = type
        .toString()
        .split(",")
        .map((t) => +t)
        .filter((t) => t > 0);
    }

    const where = {
      AND: [
        categoryList.length > 0 ? { categoryId: { in: categoryList } } : {},
        typeList.length > 0 ? { typeId: { in: typeList } } : {},
      ],
    };

    const options = {
      where,
      take: +limit + 1,
      skip: lastCursor ? 1 : 0,
      cursor: lastCursor ? { id: +lastCursor } : undefined,
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        discount: true,
        status: true,
        images: {
          select: {
            id: true,
            path: true,
          },
          take: 1, // take first img
        },
      },
      orderBy: {
        id: "asc",
      },
    };

    const cacheKey = `products:${JSON.stringify(req.query)}`;
    const products = await getOrSetCache(cacheKey, async () => {
      return await getProductsList(options);
    });

    const hasNextPage = products.length > +limit;
    if (hasNextPage) {
      products.pop();
    }
    const nextCursor =
      products.length > 0 ? products[products.length - 1].id : null;

    res.status(200).json({
      message: "Get all infinite posts",
      nextCursor,
      prevCursor: lastCursor,
      hasNextPage,
      products,
    });
  },
];

export const getCategoryType = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.userId;
  const user = await getUserById(userId!);
  checkUserIfNotExist(user);

  const categories = await getCategoriesList();
  const types = await getTypesList();

  res.status(200).json({ message: "Categories & Types", categories, types });
};

export const toggleFavourite = [
  body("productId", "Product id must not be empty").isInt({ gt: 0 }),
  body("favourite", "Favourite must not be empty").isBoolean(),
  async (req: CustomRequest, res: Response, next: NextFunction) => {
    const errors = validationResult(req).array({ onlyFirstError: true });
    if (errors.length > 0) {
      // console.log({errors:errors[0].msg})
      return next(createError(errors[0].msg, 400, errorCode.invalid));
    }

    const userId = req.userId;
    const user = await getUserById(userId!);
    checkUserIfNotExist(user);

    const { productId, favourite } = req.body;

    if (favourite) await addProductToFavourite(user!.id, productId);
    else await removeProductFromFavourite(user!.id, productId);

    await cacheQueue.add(
      "invalidate-product-cache",
      {
        pattern: "products:*",
      },
      {
        jobId: `invalidate-${Date.now()}`,
        priority: 1,
      },
    );

    res.status(200).json({
      message: favourite
        ? "Successfully added favourite"
        : "Successfully removed favourite",
    });
  },
];
