/* eslint-disable import/no-extraneous-dependencies */
const Stripe = require("stripe");
const { v4: uuidv4 } = require("uuid");
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const utilsCommon = require("../../utils/common");
const { selectRecords, updateRecord } = require("../../helpers/db.helper");
const { MESSAGES } = require("../../constants/messages");
const db = require("../../database/db");
const { dashBoardURL } = require("../../database/db");

exports.makePayment = async (data, tokenData) => {
  try {
    if (!data || !tokenData) {
      return utilsCommon.handleInvalidParams();
    }
    const user = await selectRecords(
      "payment_details",
      ["amount", "currency"],
      {
        where: ["session_id"],
        params: [data.sessionId],
      },
    );

    if (user.data.length) {
      return utilsCommon.handleSuccess(
        "",
        MESSAGES.PAYMENT.PAYMENT_DETAILS_ALREADY_EXISTS,
      );
    }

    const query = `
    INSERT INTO payment_details (user_id, customer_id,payment_intent_id, amount, currency, payment_method, status,card_last4,card_brand,exp_month,exp_year,plantype,session_id,payment_date,payment_exp_date,cts, uts)
    VALUES ($1, $2, $3, $4, $5, $6, $7,$8 ,$9, $10, $11, $12, $13, $14, $15,NOW(), NOW());`;
    await db.query(query, [
      tokenData.id,
      tokenData.customerId || null,
      data.paymentIntentId,
      data.amount,
      data.currency,
      data.payment_method,
      data.status,
      data.last4 || null,
      data.brand || null,
      data.expMonth || null,
      data.expYear || null,
      data.planType,
      data.sessionId,
      data.paymentDate,
      data.paymentExpDate,
    ]);
    return utilsCommon.handleSuccess("", MESSAGES.PAYMENT.PAYMENT_SUCCESSFUL);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.checkPaymentStatusForParticularUser = async (queryParam) => {
  try {
    const {
      pageNumber,
      pageSize,
      userId,
      columnDisplayValue = "true",
      from,
      to,
    } = queryParam;

    let { sortBy = "cts", sortOrder = "asc" } = queryParam;

    if (!pageNumber || !pageSize || !userId) {
      return utilsCommon.handleInvalidParams();
    }

    let limitQuery = "";
    limitQuery = utilsCommon.getPaginationClause({ pageNumber, pageSize });
    const sortColumn = {
      amount: "amount",
      payment_date: "payment_date",
      payment_exp_date: "payment_exp_date",
      cts: "cts",
    };
    if (!sortColumn[sortBy]) {
      return utilsCommon.handleInvalidSorting();
    }

    let dateCondition = "";
    if (from && to) {
      dateCondition = ` and payment_date BETWEEN '${from} 00:00:00' AND '${to} 23:59:59'`;
    }

    let columns = "";

    if (columnDisplayValue === "true") {
      columns = `
        id,
        amount,
        status,
        currency,
        payment_date,
        payment_exp_date,
        plantype`;
    } else {
      columns = `COUNT(id) as Full_Count`;
      limitQuery = "";
      sortBy = "";
      sortOrder = "";
    }

    const findQuery = `select ${columns} from payment_details where user_id = $1 
        ${dateCondition}
        ${utilsCommon.getOrderByClause({ sortBy: sortColumn[sortBy], sortOrder })}
        ${limitQuery};`;

    const { rows } = await db.query(findQuery, [userId]);

    if (!rows.length) {
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.PAYMENT.PAYMENT_DETAILS_NOT_FOUND,
      );
    }

    return utilsCommon.handleSuccess(
      rows,
      MESSAGES.PAYMENT.PAYMENT_DETAILS_FOUND,
    );
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.checkoutSession = async (bodyData) => {
  try {
    if (!bodyData.price) {
      return utilsCommon.handleInvalidParams();
    }

    const convertToCents = Math.round(bodyData.price * 100);

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    let successUrl;
    let cancelUrl;
    if (bodyData.creditFlag) {
      successUrl = `${dashBoardURL}/dashboards/creditsuccess`;
      cancelUrl = `${dashBoardURL}/dashboards/creditSubscription`;
    } else {
      successUrl = `${dashBoardURL}/dashboards/success`;
      cancelUrl = `${dashBoardURL}/dashboards/subscription`;
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: bodyData?.name }, // Dynamic product name
            unit_amount: convertToCents, // Dynamic price in cents
          },
          quantity: 1, // Always 1
        },
      ],
      mode: "payment",
      customer_email: bodyData.email,
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    return utilsCommon.handleSuccess({
      data: session.id,
      messages: MESSAGES.PAYMENT.PAYMENT_DETAILS_FOUND,
    });
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.paymentStatus = async (params) => {
  try {
    const { sessionID } = params;

    if (!sessionID) {
      return utilsCommon.handleInvalidParams();
    }
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    // Fetch session details from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionID, {
      expand: ["payment_intent"],
    });

    const paymentDate = new Date(session.payment_intent.created * 1000);

    const paymentIntent = session.payment_intent;

    const charge = await stripe.charges.retrieve(paymentIntent.latest_charge);

    const responseData = {
      paymentIntentId: paymentIntent.id,
      amount: session.amount_total / 100, // Convert cents to dollars
      currency: session.currency,
      payment_method: paymentIntent.payment_method_types[0], // Card, etc.
      status: session.payment_status, // "paid" or "unpaid"
      last4: charge.payment_method_details.card.last4, // Last 4 digits of card
      brand: charge.payment_method_details.card.brand,
      expMonth: charge.payment_method_details.card.exp_month,
      expYear: charge.payment_method_details.card.exp_year,
      email: session.customer_details?.email,
      paymentDate,
    };

    return utilsCommon.handleSuccess(
      responseData,
      MESSAGES.PAYMENT.PAYMENT_SUCCESSFUL,
    );
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.generateInvoice = async (file, bodyData, userData) => {
  const { sessionId } = bodyData;

  if (!file || !sessionId) {
    return utilsCommon.handleInvalidParams();
  }

  try {
    // AWS S3 Configuration
    const s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

    const myuuid = uuidv4();

    const fileName = `${myuuid}.${userData.id}`;

    // Upload File to S3
    const uploadParams = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: fileName,
      Body: file.buffer,
      ContentType: "application/pdf",
      ACL: "public-read",
    };

    await s3.send(new PutObjectCommand(uploadParams));

    // Generate File URL
    const fileUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;

    // Add File url in the DB
    await updateRecord(
      "payment_details",
      {
        invoice_url: fileUrl,
      },
      { user_id: userData.id, session_id: sessionId },
    );

    const textBody = utilsCommon.emailTemplate("Invoice", "", "");

    // Convert buffer to base64
    const base64PDF = file.buffer.toString("base64");

    const emailData = {
      to: userData.email,
      subject: MESSAGES.EMAIL_SUBJECT.PAYMENT,
      text: textBody,
      attachment: {
        filename: fileName,
        content: base64PDF,
        contentType: "application/pdf",
      },
    };

    // Send Mail to the user
    await utilsCommon.callMsApiCalForSendEmail(emailData);

    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.downloadInvoice = async (data) => {
  try {
    const { id } = data;

    const user = await selectRecords("payment_details", ["invoice_url"], {
      where: ["id"],
      params: [id],
    });

    if (user.data.length === 0) {
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.COMMON.NO_DATA_FOUND,
      );
    }

    if (user.data[0].invoice_url == null) {
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.PAYMENT.INVOICE_NOT_GENERATE,
      );
    }

    const fileUrl = user.data[0].invoice_url;

    const fileName = fileUrl.split("/").pop();

    // AWS S3 Configuration
    const s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

    // Get S3 object
    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: fileName,
    };

    const command = new GetObjectCommand(params);
    const signedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });

    return utilsCommon.handleSuccess(signedUrl);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.updateCredit = async (data) => {
  const { credit, userId } = data;
  try {
    if (!credit || typeof credit !== "number" || !userId) {
      return utilsCommon.handleInvalidParams();
    }

    if (credit < 0) {
      return utilsCommon.handleErrorWithErrorMessage(
        MESSAGES.PAYMENT.CREDIT_SHOULD_PLUS,
      );
    }

    const user = await selectRecords("users", ["credit"], {
      where: ["id"],
      params: [userId],
    });

    if (!user.data.length) {
      return utilsCommon.handleDataNotFound();
    }

    let totalcredit = credit;

    if (user.data[0].credit > 0) {
      totalcredit = parseFloat(user.data[0].credit) + credit;
    }

    await updateRecord("users", { credit: totalcredit }, { id: userId });

    return utilsCommon.handleSuccess();
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.userData = async (params) => {
  const { id } = params;
  try {
    if (!id) {
      return utilsCommon.handleInvalidParams();
    }
    const user = await selectRecords("users", ["id", "credit"], {
      where: ["id"],
      params: [id],
    });
    return utilsCommon.handleSuccess(user.data);
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};
