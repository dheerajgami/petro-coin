import multer from "multer";
import path from "node:path";
import fs from "node:fs";

// Automatically create directories if they don't exist
const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Separate folders based on what is being uploaded
    let folder = "uploads/misc/";
    
    if (file.fieldname === "profilePhoto") {
      folder = "uploads/profiles/";
    } else if (file.fieldname === "kycDocument" || file.fieldname === "nationalIdDocument" || file.fieldname === "bankPassbook") {
      folder = "uploads/kyc/";
    } else if (file.fieldname === "selfiePhoto") {
      folder = "uploads/selfies/";
    }
    
    ensureDir(folder);
    cb(null, folder);
  },
  
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueName + path.extname(file.originalname).toLowerCase());
  },
});

const fileFilter = (req, file, cb) => {
  // Allow only safe file types
  const allowedImageTypes = /jpeg|jpg|png/;
  const allowedDocTypes = /pdf|jpeg|jpg|png/;

  const extname = path.extname(file.originalname).toLowerCase();
  
  if (file.fieldname === "kycDocument" || file.fieldname === "nationalIdDocument" || file.fieldname === "bankPassbook") {
    // For KYC docs, allow PDFs and Images
    if (allowedDocTypes.test(extname)) {
      return cb(null, true);
    } else {
      return cb(new Error("Invalid file type. Only PDF, JPEG, JPG, and PNG are allowed for KYC."));
    }
  } else if (allowedImageTypes.test(extname)) {
    // For Profile Photos / Selfies, allow only Images
    return cb(null, true);
  } else {
    return cb(new Error("Invalid file type. Only JPEG, JPG, and PNG images are allowed."));
  }
};

// User requested a maximum file size limit of 2MB
const limits = {
  fileSize: 2 * 1024 * 1024, // 2 MB
};

export const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: limits,
});
