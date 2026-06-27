"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const compression_1 = __importDefault(require("compression"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const i18next_1 = __importDefault(require("i18next"));
const i18next_fs_backend_1 = __importDefault(require("i18next-fs-backend"));
const i18next_http_middleware_1 = __importDefault(require("i18next-http-middleware"));
const path_1 = __importDefault(require("path"));
const v1_1 = __importDefault(require("./routes/v1"));
const rateLimiter_1 = require("./middlewares/rateLimiter");
exports.app = (0, express_1.default)();
var whitelist = ["http://example1.com", "http://localhost:5173"];
var corsOptions = {
    origin: function (origin, callback) {
        // Allow requests with no origin ( like mobile apps or curl requests)
        if (!origin)
            return callback(null, true);
        if (whitelist.includes(origin)) {
            return callback(null, true);
        }
        else {
            callback(new Error("Not allowed by CORS"));
        }
    },
    credential: true,
};
exports.app
    .use((0, morgan_1.default)("dev"))
    .use(express_1.default.urlencoded({ extended: true }))
    .use(express_1.default.json())
    .use((0, cookie_parser_1.default)())
    .use((0, cors_1.default)(corsOptions))
    .use((0, helmet_1.default)())
    .use((0, compression_1.default)())
    .use(rateLimiter_1.limiter);
i18next_1.default
    .use(i18next_fs_backend_1.default)
    .use(i18next_http_middleware_1.default.LanguageDetector)
    .init({
    backend: {
        loadPath: path_1.default.join(process.cwd(), "src/locales", "{{lng}}", "{{ns}}.json"),
    },
    detection: {
        order: ["querystring", "cookie"],
        caches: ["cookie"],
    },
    fallbackLng: "en",
    preload: ["en", "mm"],
});
exports.app.use(i18next_http_middleware_1.default.handle(i18next_1.default));
exports.app.use(express_1.default.static("public"));
// app.use(express.static("uploads/images"));
// app.use(express.static("uploads"));
exports.app.use(v1_1.default);
// app.get('/health',check,(req:CustomRequest,res:Response)=>{
//   // throw new Error('something wrong');
//   res.status(200).json({message:"hello we are ready for sending response",
//     userId:req.userId
//   })
// })
exports.app.use((error, req, res, next) => {
    const status = error.status || 500;
    const message = error.message || "Server Error";
    const errorCode = error.code || "Error_Code";
    res.status(status).json({ message, error: errorCode });
});
// cron jobs
// cron.schedule("* * * * *", async () => {
//   console.log("Running a task every minute ------------------");
//   const setting = await getSettingStatus("maintenance");
//   if (setting?.value === "true") {
//     await createOrUpdateSettingStatus("maintenance", "false");
//     console.log("Maintenance mode turned off -----------------");
//   }
// });
//# sourceMappingURL=app.js.map