import { Request, Response, NextFunction } from "express";
import { query, body, validationResult } from "express-validator";
import path from "path";
import { unlink } from "fs/promises";
import bcrypt from "bcrypt";

import { errorCode } from "../../../config/errorCode";
import { authorise } from "../../utils/authorise";
import { getUserById, updateUser } from "../../services/authService";
import { checkUserIfNotExist } from "../../utils/auth";
import { createError } from "../../utils/error";
import { checkUploadFile } from "../../utils/check";
import ImageQueue from "../../jobs/queues/imageQueue";

interface CustomRequest extends Request {
  userId?: number;
}

export const changeLanguage = [
  query("lng", "Invalid Language Code.")
    .trim()
    .notEmpty()
    .matches("^[a-z]+$")
    .isLength({ min: 2, max: 3 }),
  (req: CustomRequest, res: Response, next: NextFunction) => {
    const errors = validationResult(req).array({ onlyFirstError: true });
    if (errors.length > 0) {
      // console.log({errors:errors[0].msg})
      return next(createError(errors[0].msg, 400, errorCode.invalid));
    }

    const { lng } = req.query;
    res.cookie("i18next", lng);
    res.status(200).json({ message: req.t("changeLan", { lang: lng }) });
  },
];

export const testPermission = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.userId;
  const user = await getUserById(userId!);
  checkUserIfNotExist(user);

  const info: any = { title: "Testing Permission" };
  const can = authorise(true, user!.role, "AUTHOR");

  if (can) {
    info.content = "You have permission to access this content.";
  }
  res.status(200).json({ info });
};

export const uploadProfile = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.userId;
  const image = req.file;
  const user = await getUserById(userId!);
  checkUserIfNotExist(user);
  checkUploadFile(image);

  const fileName = image!.filename;

  if (user?.image) {
    const filePath = path.join(
      __dirname,
      "../../..",
      "/uploads/images",
      user?.image,
    );
    try {
      await unlink(filePath);
    } catch (err) {
      console.log("error", err);
    }
  }

  const userData = { image: fileName };
  await updateUser(user?.id!, userData);
  res.status(200).json({
    message: "Profile picture uploaded successfully",
    image: fileName,
  });
};

export const uploadProfileOptimize = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.userId;
  const image = req.file;
  const user = await getUserById(userId!);
  checkUserIfNotExist(user);
  checkUploadFile(image);

  const splitFileName = req.file?.filename.split(".")[0];
  const job = await ImageQueue.add(
    "optimize-image",
    {
      filePath: req.file?.path,
      fileName: `${splitFileName}.webp`,
      width: 200,
      height: 200,
      quality: 50,
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    },
  );

  // try {
  //   const optimizeImgPath = path.join(
  //     __dirname,
  //     "../../..",
  //     "/uploads/images",
  //     fileName,
  //   );
  //   await sharp(req.file?.buffer)
  //     .resize(200, 200)
  //     .webp({ quality: 80 })
  //     .toFile(optimizeImgPath);
  // } catch (err) {
  //   console.error(err);
  //   res.status(500).json({
  //     message: "Image optimization failed",
  //   });
  //   return;
  // }

  if (user?.image) {
    try {
      const originalFilePath = path.join(
        __dirname,
        "../../..",
        "/uploads/images",
        user?.image,
      );
      const optimizedFilePath = path.join(
        __dirname,
        "../../..",
        "/uploads/optimize",
        user?.image.split(".")[0] + ".webp",
      );

      await unlink(originalFilePath);
      await unlink(optimizedFilePath);
    } catch (err) {
      console.log("error", err);
    }
  }

  const userData = { image: req.file?.filename };
  await updateUser(user?.id!, userData);

  res.status(200).json({
    message: "Profile picture uploaded successfully",
    image: splitFileName + ".webp",
    jobId: job.id,
  });
};

export const uploadProfileMultiple = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction,
) => {
  console.log("req.files ---------------", req.files);
  //   const userId = req.userId;
  //   const images = req.files;
  //   const user = await getUserById(userId!);
  //   checkUserIfNotExist(user);

  //   const fileNames:string[] = [];
  // images?.forEach((image:Express.Multer.File) => (
  //     checkUploadFile(images);
  //     fileNames.push(image.filename);
  // )
  res.status(200).json({
    message: "Multiple Profile picture uploaded successfully",
  });
};

export const getMyPhoto = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction,
) => {
  const file = path.join(
    __dirname,
    "../../..",
    "/uploads/images",
    "1780649422620-796439876-3.jpg", //      user?.image,
  );
  res.sendFile(file, (err) => res.status(404).send("File not found"));
};

export const changePassword = [
  body("currentPassword", "Current Password must be 8 digits.")
    .trim()
    .notEmpty()
    .matches("^[0-9]+$")
    .isLength({ min: 8, max: 8 }),
  body("password", "Password must be 8 digits.")
    .trim()
    .notEmpty()
    .matches("^[0-9]+$")
    .isLength({ min: 8, max: 8 }),
  body("confirmPassword")
    .trim()
    .notEmpty()
    .withMessage("Confirm Password is required.")
    .matches("^[0-9]+$")
    .withMessage("Confirm Password must contain only digits.")
    .isLength({ min: 8, max: 8 })
    .withMessage("Confirm Password must be 8 digits.")
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Password and confirm password do not match.");
      }
      return true;
    }),
  async (req: CustomRequest, res: Response, next: NextFunction) => {
    const userId = req.userId;
    const user = await getUserById(userId!);
    checkUserIfNotExist(user);

    const { currentPassword, password } = req.body;

    if (currentPassword === password) {
      return next(
        createError(
          "New password must be different from the current password.",
          400,
          errorCode.invalidPassword,
        ),
      );
    }

    const isMatchPassword = await bcrypt.compare(
      currentPassword,
      user!.password,
    );
    if (!isMatchPassword) {
      return next(
        createError(req.t("wrongPassword"), 401, errorCode.invalidPassword),
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userUpdateData = {
      password: hashedPassword,
      randToken: "",
    };

    await updateUser(user!.id, userUpdateData);
    res.clearCookie("accessToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      path: "/",
    });
    res
      .clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        path: "/",
      })
      .status(200)
      .json({
        message:
          "Your password has been changed successfully. Please sign in again using your new password.",
        userId: user!.id,
      });
  },
];
