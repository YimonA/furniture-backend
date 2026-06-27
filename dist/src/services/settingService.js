"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrUpdateSettingStatus = exports.getSettingStatus = void 0;
const adapter_pg_1 = require("@prisma/adapter-pg");
const client_1 = require("../generated/prisma/client");
const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new adapter_pg_1.PrismaPg({ connectionString });
const prisma = new client_1.PrismaClient({ adapter });
// const prisma = new PrismaClient();
const getSettingStatus = async (key) => {
    return prisma.setting.findUnique({
        where: { key }
    });
};
exports.getSettingStatus = getSettingStatus;
const createOrUpdateSettingStatus = async (key, value) => {
    return prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value }
    });
};
exports.createOrUpdateSettingStatus = createOrUpdateSettingStatus;
//# sourceMappingURL=settingService.js.map