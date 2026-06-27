import { errorCode } from "../../config/errorCode";

export const checkUserExits = (user: any) => {
  if (user) {
    const error: any = new Error("This phone number is already registered.");
    error.status = 409;
    error.code = errorCode.userExist;
    throw error;
  }
};

export const checkOtpErrorIfSameDate = (
  isSameDate: boolean,
  errorCount: number,
) => {
  if (isSameDate && errorCount === 5) {
    const error: any = new Error(
      "Otp wrong 5 times today. Please try again tomorrow.",
    );
    error.status = 401;
    error.code = errorCode.overLimit;
    throw error;
  }
};

export const checkOtpRow = (otpRow: any) => {
  if (!otpRow) {
    const error: any = new Error("Phone number is invalid.");
    error.status = 400;
    error.code = errorCode.invalid;
    throw error;
  }
};

export const checkUserIfNotExist = (user: any) => {
  if (!user) {
    const error: any = new Error("Phone number has not registered.");
    error.status = 401;
    error.code = errorCode.unauthenticated;
    throw error;
  }
};
