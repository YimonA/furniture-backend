import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { errorCode } from "../../config/errorCode";
import { getUserById, updateUser } from "../services/authService";
import { createError } from "../utils/error";

interface CustomRequest extends Request {
  userId?: number;
}

export const auth = (req: CustomRequest, res: Response, next: NextFunction) => {
  const platform = req.headers["x-platform"];
  if (platform === "mobile") {
    const accessTokenMobile = req.headers.authorization?.split(" ")[1];
    console.log("Request from mobile", accessTokenMobile);
  } else {
    console.log("Request from web.");
  }
  const accessToken = req.cookies ? req.cookies.accessToken : null;
  const refreshToken = req.cookies ? req.cookies.refreshToken : null;

  if (!refreshToken) {
    return next(
      createError("You are not authenticated.", 401, errorCode.unauthenticated),
    );
  }

  const generateNewTokens = async () => {
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET!) as {
        id: number;
        phone: string;
      };
    } catch (error) {
      return next(
        createError(
          "You are not authenticated.",
          401,
          errorCode.unauthenticated,
        ),
      );
    }
    if (isNaN(decoded.id)) {
      return next(
        createError(
          "You are not authenticated.",
          401,
          errorCode.unauthenticated,
        ),
      );
    }

    const user = await getUserById(decoded.id);
    if (!user) {
      return next(
        createError(
          "This account has not registered.",
          401,
          errorCode.unauthenticated,
        ),
      );
    }
    if (user!.phone !== decoded.phone) {
      return next(
        createError(
          "You are not authenticated user.",
          401,
          errorCode.unauthenticated,
        ),
      );
    }

    if (user!.randToken !== refreshToken) {
      return next(
        createError(
          "You are not authenticated.",
          401,
          errorCode.unauthenticated,
        ),
      );
    }

    const accessTokenPayload = { id: user!.id };
    const refreshTokenPayload = { id: user!.id, phone: user!.phone };

    const newAccessToken = jwt.sign(
      accessTokenPayload,
      process.env.ACCESS_TOKEN_SECRET!,
      { expiresIn: 60 * 15 },
    ); // 15 minutes

    const newRefreshToken = jwt.sign(
      refreshTokenPayload,
      process.env.REFRESH_TOKEN_SECRET!,
      { expiresIn: "30d" },
    );

    const userUpdateData = {
      randToken: newRefreshToken,
    };

    await updateUser(user!.id, userUpdateData);

    res
      .cookie("accessToken", newAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        maxAge: 60 * 15 * 1000, // 15 minutes
      })
      .cookie("refreshToken", newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });
    req.userId = user.id;
    next();
  };

  if (!accessToken) {
    generateNewTokens(); // await generateNewTokens()
    // const err: any = new Error("Access Token has expired.");
    // err.status = 401;
    // err.code = errorCode.accessTokenExpired;
    // return next(err);
  } else {
    let decoded;
    try {
      decoded = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET!) as {
        id: number;
      };

      if (isNaN(decoded.id)) {
        return next(
          createError(
            "You are not authenticated user.",
            401,
            errorCode.unauthenticated,
          ),
        );
      }

      req.userId = decoded.id;
      next();
    } catch (error: any) {
      let err: any;

      if (error.name === "TokenExpiredError") {
        generateNewTokens(); // await generateNewTokens()
        // err = new Error("Access Token is expired.");
        // err.status = 401;
        // err.code = errorCode.accessTokenExpired;
      } else {
        return next(
          createError("Access Token is invalid.", 400, errorCode.attack),
        );
      }
    }
  }
};
