import { Prisma } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/prisma";
import * as bcrypt from "bcrypt";
import { faker } from '@faker-js/faker';

// const userData: Prisma.UserCreateInput[] = [
//   {
//     phone: "778661260",
//     password: "",
//     randToken: "sfwfx23rbkxg982ntxf87",
//   },
//   {
//     phone: "778661261",
//     password: "",
//     randToken: "sfwfx23rbkxg982ntxf87",
//   },
//   {
//     phone: "778661262",
//     password: "",
//     randToken: "sfwfx23rbkxg982ntxf87",
//   },
//   {
//     phone: "778661263",
//     password: "",
//     randToken: "sfwfx23rbkxg982ntxf87",
//   },
//   {
//     phone: "778661264",
//     password: "",
//     randToken: "sfwfx23rbkxg982ntxf87",
//   },
// ];

export function createRandomUser() {
  return {
    phone:faker.phone.number({style:'international'}),
    password: '',
    randToken:faker.internet.jwt()
  };
}

export const userData = faker.helpers.multiple(createRandomUser, {
  count: 5,
});

async function main() {
  console.log("start seeding...");
  const salt = await bcrypt.genSalt(10);
  const password = await bcrypt.hash("12345678", salt);

  for (const u of userData) {
    u.password = password;
    await prisma.user.create({
      data: u,
    });
  }
  console.log("seeding finished.");
}

main().then(async ()=>{
    await prisma.$disconnect();
}).catch(async (e)=>{
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
})