"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAPost = exports.updateAPost = exports.getPostById = exports.createAPost = void 0;
const adapter_pg_1 = require("@prisma/adapter-pg");
const client_1 = require("../generated/prisma/client");
const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new adapter_pg_1.PrismaPg({ connectionString });
const prisma = new client_1.PrismaClient({ adapter });
const createAPost = async (postData) => {
    const data = {
        title: postData.title,
        content: postData.content,
        body: postData.body,
        image: postData.image,
        author: {
            connect: { id: postData.authorId },
        },
        category: {
            connectOrCreate: {
                where: { name: postData.category },
                create: {
                    name: postData.category,
                },
            },
        },
        type: {
            connectOrCreate: {
                where: { name: postData.type },
                create: {
                    name: postData.type,
                },
            },
        },
    };
    if (postData.tags && postData.tags.length > 0) {
        data.tags = {
            connectOrCreate: postData.tags.map((tagName) => ({
                where: { name: tagName },
                create: {
                    name: tagName,
                },
            })),
        };
    }
    return prisma.post.create({ data });
};
exports.createAPost = createAPost;
const getPostById = (id) => {
    return prisma.post.findUnique({
        where: { id },
    });
};
exports.getPostById = getPostById;
const updateAPost = async (postId, postData) => {
    const data = {
        title: postData.title,
        content: postData.content,
        body: postData.body,
        category: {
            connectOrCreate: {
                where: { name: postData.category },
                create: {
                    name: postData.category,
                },
            },
        },
        type: {
            connectOrCreate: {
                where: { name: postData.type },
                create: {
                    name: postData.type,
                },
            },
        },
    };
    if (postData.image) {
        data.image = postData.image;
    }
    if (postData.tags && postData.tags.length > 0) {
        data.tags = {
            set: [],
            connectOrCreate: postData.tags.map((tagName) => ({
                where: { name: tagName },
                create: {
                    name: tagName,
                },
            })),
        };
    }
    return prisma.post.update({
        where: { id: postId },
        data,
    });
};
exports.updateAPost = updateAPost;
const deleteAPost = async (id) => {
    return prisma.post.delete({
        where: { id }
    });
};
exports.deleteAPost = deleteAPost;
//# sourceMappingURL=postService.js.map