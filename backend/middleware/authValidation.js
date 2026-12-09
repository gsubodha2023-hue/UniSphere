const { body, validationResult } = require("express-validator");

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: errors.array()[0].msg,
      errors: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
      })),
    });
  }

  return next();
};

const nameRule = () =>
  body("name")
    .isString()
    .withMessage("Name must be a string")
    .bail()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("Name must contain 1 to 100 characters");

const emailRule = () =>
  body("email")
    .isString()
    .withMessage("Email must be a string")
    .bail()
    .trim()
    .isLength({ max: 254 })
    .withMessage("Email is too long")
    .bail()
    .isEmail()
    .withMessage("Please provide a valid email")
    .bail()
    .customSanitizer((value) => value.toLowerCase());

const passwordRule = () =>
  body("password")
    .isString()
    .withMessage("Password must be a string")
    .bail()
    .isLength({ min: 6 })
    .withMessage("Password must contain at least 6 characters")
    .bail()
    .custom((value) => {
      if (Buffer.byteLength(value, "utf8") > 72) {
        throw new Error("Password must not exceed 72 bytes");
      }
      return true;
    });

const optionalText = (field) =>
  body(field)
    .optional()
    .isString()
    .withMessage(`${field} must be a string`)
    .bail()
    .trim()
    .isLength({ max: 200 })
    .withMessage(`${field} must not exceed 200 characters`);

const yearRule = () =>
  body("year")
    .optional()
    .custom((value) => {
      if (
        typeof value !== "number" &&
        typeof value !== "string"
      ) {
        throw new Error("Year must be an integer");
      }

      if (!/^[1-7]$/.test(String(value))) {
        throw new Error("Year must be between 1 and 7");
      }

      return true;
    })
    .bail()
    .toInt();

const registerValidation = [
  nameRule(),
  emailRule(),
  passwordRule(),
  optionalText("university"),
  optionalText("degree"),
  yearRule(),
  validate,
];

const loginValidation = [
  emailRule(),
  body("password")
    .isString()
    .withMessage("Password must be a string")
    .bail()
    .notEmpty()
    .withMessage("Password is required"),
  validate,
];

const profileValidation = [
  nameRule().optional(),
  optionalText("university"),
  optionalText("degree"),
  yearRule(),

  body("theme")
    .optional()
    .isString()
    .bail()
    .isIn(["light", "dark"])
    .withMessage("Theme must be light or dark"),

  body("profileImage")
    .optional()
    .isString()
    .withMessage("Profile image must be a string")
    .bail()
    .isLength({ max: 2048 })
    .withMessage("Profile image value is too long"),

  passwordRule().optional(),

  validate,
];

module.exports = {
  registerValidation,
  loginValidation,
  profileValidation,
};
