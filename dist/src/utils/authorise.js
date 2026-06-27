"use strict";
// authorise(true, user.role, "AUTHOR", "ADMIN");
// authorise(false, user.role, "USER");
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorise = void 0;
const authorise = (permission, userRole, ...roles) => {
    const result = roles.includes(userRole);
    let grant = true;
    if (permission && !result) {
        grant = false;
    }
    if (!permission && result) {
        grant = false;
    }
    return grant;
};
exports.authorise = authorise;
//# sourceMappingURL=authorise.js.map