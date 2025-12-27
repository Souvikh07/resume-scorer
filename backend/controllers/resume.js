require("dotenv").config();
const ResumeModel = require("../models/resume");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const path = require("path");
const { CohereClient } = require("cohere-ai");

const cohere = new CohereClient({
  token: process.env.COHERE_API_KEY,
});

exports.addResume = async (req, res) => {
  try {
    // Fixed: Changed field names to match frontend (jobDesc -> job_desc, userId -> user)
    const { jobDesc: job_desc, userId: user } = req.body;

    // Validation: Check if file and required fields are present
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    if (!job_desc || !user) {
      return res
        .status(400)
        .json({ error: "Missing required fields: jobDesc or userId" });
    }

    // console. log(req.file);
    // console. log(job_desc,user)
    const pdfBuffer = req.file.buffer || null;
    const pdfPath = req.file.path;
    const fs = require("fs");
    const dataBuffer = fs.readFileSync(pdfPath);
    const pdfData = await pdfParse(dataBuffer);
    const message = `
            You are a resume screening assistant.
            Compare the following resume text with the provided Job Description (JD) and give a match score (0-100) and feedback.

            Resume:
            ${pdfData.text}

            Job Description:
            ${job_desc}

            Return the score and a brief explanation in this format:
            Score: XX
            Reason: ...

            `;
    // Changed: Migrated from cohere.generate() to cohere.chat() (Generate API was deprecated)
    // Changed: Updated model from "command" to "command-r-08-2024" (old model was removed)
    // Changed: Changed parameter from "prompt" to "message" (Chat API format)
    const response = await cohere.chat({
      model: "command-r-08-2024",
      message: message,
      max_tokens: 100,
      temperature: 0.7,
    });

    // Changed: Updated response access from response.generations[0].text to response.text (Chat API response structure)
    // Note: Cohere Chat API might return text in different structure, checking both possibilities
    let result = response.text || response.message?.content || "";

    if (!result) {
      console.error("No response text from Cohere API:", response);
      return res
        .status(500)
        .json({ error: "Failed to get response from AI service" });
    }

    //console.log(result);
    //seperating score
    const match = result.match(/Score: \s*(\d+)/);
    const score = match ? parseInt(match[1], 10) : null;
    //seperating reason
    const reasonMatch = result.match(/Reason: \s*([\s\S]*)/);
    const reason = reasonMatch ? reasonMatch[1].trim() : null;

    // Validation: Check if score and reason were extracted successfully
    if (score === null || reason === null) {
      console.error("Failed to parse AI response:", result);
      return res.status(500).json({
        error: "Failed to parse AI response",
        message: "AI response format was unexpected. Please try again.",
      });
    }

    // console.log(score);
    // console.log(reason);

    const newResume = new ResumeModel({
      user,
      resume_name: req.file.originalname, //originalname bcz name not working
      job_desc,
      score,
      feedback: reason,
    });
    await newResume.save();
    fs.unlinkSync(pdfPath); // remove temp file
    res
      .status(200)
      .json({ message: "Your analysis are ready", data: newResume });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Server error", message: error.message });
  }
};

exports.getAllResumesForUser = async (req, res) => {
  try {
    const { user } = req.params;
    let resumes = await ResumeModel.find({ user: user }).sort({
      createdAt: -1,
    });
    return res
      .status(200)
      .json({ message: "Your Previous History", resumes: resumes });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ error: "Server error", message: err.message });
  }
};

exports.getResumeForAdmin = async (req, res) => {
  try {
    let resumes = await ResumeModel.find({})
      .sort({ createdAt: -1 })
      .populate("user");
    return res
      .status(200)
      .json({ message: "Fetched All History", resumes: resumes });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ error: "Server error", message: err.message });
  }
};
