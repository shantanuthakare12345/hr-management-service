// =====================================
// AUTOMATIC IMAGE COMPRESSION
// =====================================

export const compressImage = async (file) => {

  // Validate selected file

  if (!file || file.size === 0) {
    throw new Error("Please select a valid image.");
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      "Only JPG, PNG and WebP images are supported."
    );
  }

  // Image configuration

  const MAX_WIDTH = 500;
  const MAX_HEIGHT = 500;
  const QUALITY = 0.85;

  let objectUrl = null;

  try {

    // Create temporary image URL

    objectUrl = URL.createObjectURL(file);

    // Load selected image

    const image = await new Promise((resolve, reject) => {

      const img = new Image();

      img.onload = () => resolve(img);

      img.onerror = () => {
        reject(
          new Error("Unable to load the selected image.")
        );
      };

      img.src = objectUrl;

    });

    // Get original dimensions

    let width = image.naturalWidth;
    let height = image.naturalHeight;

    if (!width || !height) {
      throw new Error("Invalid image dimensions.");
    }

    // =====================================
    // RESIZE IMAGE
    // MAINTAIN ORIGINAL ASPECT RATIO
    // =====================================

    const scale = Math.min(
      MAX_WIDTH / width,
      MAX_HEIGHT / height,
      1
    );

    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));

    // =====================================
    // CREATE CANVAS
    // =====================================

    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error(
        "Image processing is not supported."
      );
    }

    // Improve image quality

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    // White background for transparent images

    context.fillStyle = "#ffffff";

    context.fillRect(
      0,
      0,
      width,
      height
    );

    // Draw resized image

    context.drawImage(
      image,
      0,
      0,
      width,
      height
    );

    // =====================================
    // CONVERT IMAGE TO JPEG
    // =====================================

    const blob = await new Promise((resolve, reject) => {

      canvas.toBlob(

        (result) => {

          if (!result || result.size === 0) {

            reject(
              new Error("Image compression failed.")
            );

            return;
          }

          resolve(result);
        },

        "image/jpeg",

        QUALITY

      );

    });

    // =====================================
    // CREATE UPLOADABLE FILE
    // =====================================

    const compressedFile = new File(

      [blob],

      "profile_photo.jpg",

      {
        type: "image/jpeg",
        lastModified: Date.now(),
      }

    );

    // Debug information

    console.log("Image compression completed", {

      originalSize: file.size,

      compressedSize: compressedFile.size,

      originalWidth: image.naturalWidth,

      originalHeight: image.naturalHeight,

      compressedWidth: width,

      compressedHeight: height,

      fileType: compressedFile.type,

    });

    return compressedFile;

  } catch (error) {

    console.error(
      "Image compression error:",
      error
    );

    throw error;

  } finally {

    // Release temporary browser memory

    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }

  }

};