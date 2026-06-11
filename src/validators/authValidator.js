import { body, validationResult } from "express-validator";

export const validateRequest = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

export const registerValidator = [
    body("role")
        .notEmpty()
        .withMessage("Role is required")
        .isIn(["customer", "merchant", "fuel", "transport", "admin"])
        .withMessage("Invalid role"),
    
    body("password")
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters long"),

    // Conditional validation based on role
    body("email")
        .if(body("role").isIn(["customer", "merchant", "admin", "fuel"]))
        .optional({ checkFalsy: true })
        .isEmail()
        .withMessage("Valid email is required"),

    // email is mandatory for customer, merchant, admin, fuel
    body("email")
        .if(body("role").isIn(["customer", "merchant", "admin", "fuel"]))
        .notEmpty()
        .withMessage("Email is required"),

    body("fullName")
        .if(body("role").equals("customer"))
        .notEmpty()
        .withMessage("Full name is required"),

    body("manager_name")
        .if(body("role").equals("fuel"))
        .notEmpty()
        .withMessage("Manager name is required"),

    body("station_name")
        .if(body("role").equals("fuel"))
        .notEmpty()
        .withMessage("Station name is required"),

    body("mobileNumber")
        .if(body("role").isIn(["customer", "merchant", "fuel"]))
        .notEmpty()
        .withMessage("Mobile number is required"),

    body("supermarket_name")
        .if(body("role").equals("merchant"))
        .notEmpty()
        .withMessage("Supermarket name is required"),

    // station_id and attendant_id are optional for fuel role
    body("station_id")
        .if(body("role").equals("fuel"))
        .optional({ checkFalsy: true }),

    body("attendant_id")
        .if(body("role").equals("fuel"))
        .optional({ checkFalsy: true }),
];

export const loginValidator = [
    body().custom((value, { req }) => {
        const { identifier, email, mobileNumber, attendant_id, attendend_id, merchant_id, merchantId, station_id } = req.body;
        if (!identifier && !email && !mobileNumber && !attendant_id && !attendend_id && !merchant_id && !merchantId && !station_id) {
            throw new Error("Identifier (Email, Mobile, Merchant ID, Station ID, or Attendant ID) is required");
        }
        return true;
    }),
    body("password")
        .if((value, { req }) => !req.body.attendant_id && !req.body.attendend_id) // Skip if attendant_id is present (assuming ID-based login for fuel)
        .notEmpty()
        .withMessage("Password is required"),
];

