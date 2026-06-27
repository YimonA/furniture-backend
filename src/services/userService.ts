import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = `${process.env.DATABASE_URL}`;

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

export const addProductToFavourite = (productId: number, userId: number) => {
  return prisma.user.update({
    where: { id: userId },
    data: {
      products: {
        connect: {
          id: productId,
        },
      },
    },
  });
};

export const removeProductFromFavourite = (
  productId: number,
  userId: number,
) => {
  return prisma.user.update({
    where: { id: userId },
    data: {
      products: {
        disconnect: {
          id: productId,
        },
      },
    },
  });
};
