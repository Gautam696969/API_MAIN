const { v4: uuidv4 } = require("uuid");
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const utilsCommon = require("../../utils/common");
const { MESSAGES } = require("../../constants/messages");
const { generateRandomShortId } = require("../../utils/utils");
const {
  addRecord,
  updateRecord,
  selectRecords,
} = require("../../helpers/db.helper");
const db = require("../../database/db");

exports.fileUpload = async (file, bodyData) => {
  try {
    const { userId, userFileName } = bodyData;

    if (!file || !userId || !userFileName) {
      return utilsCommon.handleInvalidParams();
    }

    const byteToKB = Math.round(file.size / 1024);

    // Generate Random Ids
    const id = await generateRandomShortId();

    // AWS S3 Configuration
    const s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

    const myuuid = uuidv4();

    const fileName = `${myuuid}.${file.originalname}`;

    // Upload File to S3
    const uploadParams = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: "public-read",
    };

    await s3.send(new PutObjectCommand(uploadParams));

    // Generate File URL
    const fileUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;

    const result = await addRecord("files", {
      id,
      user_id: userId,
      file_url: fileUrl,
      uploaded_at: "NOW()",
      filename: file.originalname,
      filetype: file.mimetype,
      filesize: byteToKB,
      status: true,
      user_filename: userFileName,
    });

    if (!result.data.length) {
      return utilsCommon.handleDataNotFound();
    }
    return utilsCommon.handleSuccess("", MESSAGES.FILE_UPLOAD);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getFiles = async (params) => {
  try {
    const {
      userId,
      pageNumber,
      pageSize,
      columnDisplayValue = "true",
    } = params;

    let { sortBy = "cts", sortOrder = "desc" } = params;

    if (!userId || !pageNumber || !pageSize) {
      return utilsCommon.handleInvalidParams();
    }

    const sortColumn = {
      user_filename: "user_filename",
      filesize: "filesize",
      uploaded_at: "uploaded_at",
      cts: "cts",
    };
    if (!sortColumn[sortBy]) {
      return utilsCommon.handleInvalidSorting();
    }

    let limitQuery = "";
    limitQuery = utilsCommon.getPaginationClause({ pageNumber, pageSize });

    let columns = "";

    if (columnDisplayValue === "true") {
      columns = `*`;
    } else {
      columns = `COUNT(id) as Full_Count`;
      limitQuery = "";
      sortBy = "";
      sortOrder = "";
    }

    const findQuery = `select ${columns} from files where user_id = $1 AND status = true
        ${utilsCommon.getOrderByClause({ sortBy: sortColumn[sortBy], sortOrder })}
        ${limitQuery};`;

    const { rows } = await db.query(findQuery, [userId]);

    if (!rows.length) {
      return utilsCommon.handleDataNotFound();
    }

    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.deleteFiles = async (data) => {
  const { fileId, status } = data;

  if (!fileId || typeof status !== "boolean") {
    return utilsCommon.handleInvalidParams();
  }

  await updateRecord(
    "files",
    {
      status,
    },
    { id: fileId },
  );

  return utilsCommon.handleSuccess("");
};

exports.getFilesForFilesDropdown = async (params, tokenData) => {
  try {
    const { search } = params;

    if (!tokenData.id) {
      return utilsCommon.handleInvalidParams();
    }
    let searchCondition = "";
    if (search) {
      searchCondition = ` and  user_filename ilike '%${search.trim()}%'`;
    }

    const findQuery = `select user_filename,id from files where user_id = $1 and status = true and filetype = 'application/pdf'
        ${searchCondition};`;

    const { rows } = await db.query(findQuery, [tokenData.id]);

    return utilsCommon.handleSuccess(rows);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getFileForCalling = async (params) => {
  try {
    const fileId = params.id;
    if (!fileId) {
      return utilsCommon.handleInvalidParams();
    }

    const response = await selectRecords("files", ["file_url"], {
      where: ["id"],
      params: [fileId],
    });

    return utilsCommon.handleSuccess(response);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getSignedFileUrl = async (body) => {
  try {
    const { fileUrl, download } = body; // This is your file name in S3

    const fileKey = fileUrl.split("/").pop();

    const s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

    const command = new GetObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: fileKey,
      ResponseContentDisposition: download === "true" ? "attachment" : "inline",
    });

    const signedUrl = await getSignedUrl(s3, command, { expiresIn: 60 * 5 });

    return utilsCommon.handleSuccess(signedUrl);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
