const bcrypt =
  require("bcryptjs");

const User =
  require(
    "../models/User"
  );

const generateToken =
  require(
    "../utils/generateToken"
  );
  const crypto =
  require("crypto");

const nodemailer =
  require("nodemailer");


const loginUser =
  async (req, res) => {
    try {
      const {
        email,
        password,
      } = req.body;

      // FIND USER

      const user =
        await User.findOne({
          email,
        });

      // EMAIL CHECK

      if (!user) {
        return res
          .status(404)
          .json({
            message:
              "Email not found",
          });
      }

      // PASSWORD CHECK

      const isMatch =
        await bcrypt.compare(
          password,
          user.password
        );

      if (!isMatch) {
        return res
          .status(401)
          .json({
            message:
              "Incorrect password",
          });
      }

      // OTP VERIFY CHECK

      if (
        !user.isVerified
      ) {
        return res
          .status(400)
          .json({
            message:
              "Please verify OTP first",
          });
      }

      // LOGIN SUCCESS

      res.json({
        _id: user._id,
        name: user.name,
        email:
          user.email,
        token:
          generateToken(
            user._id
          ),
      });

    } catch (error) {

      console.log(error);

      res.status(500).json({
        message:
          "Server Error",
      });

    }
  };
  
  const forgotPassword =
  async (req, res) => {
    try {
      const { email } =
        req.body;

      const user =
        await User.findOne({
          email,
        });

      if (!user) {
        return res
          .status(404)
          .json({
            message:
              "User not found",
          });
      }

      const resetToken =
        crypto
          .randomBytes(32)
          .toString(
            "hex"
          );

      user.resetPasswordToken =
        resetToken;

      user.resetPasswordExpire =
        Date.now() +
        10 * 60 * 1000;

      await user.save();

      const resetUrl =
        `https://smart-ai-backend-f9fd.onrender.com/reset-password/${resetToken}`;

      const transporter =
        nodemailer.createTransport(
          {
            service:
              "gmail",

            auth: {
              user:
                process.env.EMAIL,

              pass:
                process.env.EMAIL_PASSWORD,
            },
          }
        );

      await transporter.sendMail(
        {
          from:
            process.env.EMAIL,

          to: user.email,

          subject:
            "Password Reset",

          html: `
          <h2>Reset Password</h2>

          <a href="${resetUrl}">
            Click Here
          </a>
        `,
        }
      );

      res.json({
        message:
          "Reset link sent",
      });
    } catch (error) {
      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };
  const resetPassword =
  async (req, res) => {
    try {
      const { token } =
        req.params;

      const { password } =
        req.body;

      const user =
        await User.findOne({
          resetPasswordToken:
            token,

          resetPasswordExpire:
            { $gt: Date.now() },
        });

      if (!user) {
        return res
          .status(400)
          .json({
            message:
              "Invalid token",
          });
      }

      user.password =
        password;

      user.resetPasswordToken =
        undefined;

      user.resetPasswordExpire =
        undefined;

      await user.save();

      res.json({
        message:
          "Password Reset Successful",
      });
    } catch (error) {
      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };



  const register =
  async (req, res) => {
    try {
      const {
        name,
        email,
        password,
      } = req.body;

      const userExists =
        await User.findOne({
          email,
        });

      // USER EXISTS

      if (userExists) {

        // VERIFIED USER

        if (
          userExists.isVerified
        ) {
          return res
            .status(400)
            .json({
              message:
                "User already exists",
            });
        }

        // RESEND OTP

        const otp =
          Math.floor(
            100000 +
              Math.random() *
                900000
          ).toString();

        userExists.otp =
          otp;

        userExists.otpExpire =
          Date.now() +
          5 * 60 * 1000;

        await userExists.save();

        const transporter =
          nodemailer.createTransport(
            {
              service:
                "gmail",

              auth: {
                user:
                  process.env.EMAIL,

                pass:
                  process.env
                    .EMAIL_PASSWORD,
              },
            }
          );

        await transporter.sendMail(
          {
            from:
              process.env.EMAIL,

            to: email,

            subject:
              "Smart AI OTP Verification",

            html: `
              <h2>Your OTP</h2>

              <h1>${otp}</h1>

              <p>
                Valid for 5 minutes
              </p>
            `,
          }
        );

        return res.json({
          message:
            "OTP resent to email",
          email,
        });
      }

      // NEW USER

const hashedPassword =
  await bcrypt.hash(
    password,
    10
  );

user.password =
  hashedPassword;

      const otp =
        Math.floor(
          100000 +
            Math.random() *
              900000
        ).toString();

      const otpExpire =
        Date.now() +
        5 * 60 * 1000;

      await User.create({
        name,
        email,
        password:
          hashedPassword,
        otp,
        otpExpire,
        isVerified:
          false,
      });

      const transporter =
        nodemailer.createTransport(
          {
            service:
              "gmail",

            auth: {
              user:
                process.env.EMAIL,

              pass:
                process.env
                  .EMAIL_PASSWORD,
            },
          }
        );

      await transporter.sendMail(
        {
          from:
            process.env.EMAIL,

          to: email,

          subject:
            "Smart AI OTP Verification",

          html: `
            <h2>Your OTP</h2>

            <h1>${otp}</h1>

            <p>
              Valid for 5 minutes
            </p>
          `,
        }
      );

      res.json({
        message:
          "OTP sent to email",
        email,
      });

    } catch (error) {

      console.log(error);

      res.status(500).json({
        message:
          "Server Error",
      });

    }
  };

  
const verifyOtp =
  async (req, res) => {
    try {

      const {
        email,
        otp,
      } = req.body;

      const user =
        await User.findOne({
          email,
        });

      if (!user) {
        return res
          .status(404)
          .json({
            message:
              "User not found",
          });
      }

      if (
        user.otp !== otp
      ) {
        return res
          .status(400)
          .json({
            message:
              "Invalid OTP",
          });
      }

      if (
        user.otpExpire <
        Date.now()
      ) {
        return res
          .status(400)
          .json({
            message:
              "OTP Expired",
          });
      }

      user.isVerified =
        true;

      user.otp =
        undefined;

      user.otpExpire =
        undefined;

      await user.save();

      res.json({
        message:
          "Account Verified Successfully",

        _id: user._id,

        name: user.name,

        email:
          user.email,

        token:
          generateToken(
            user._id
          ),
      });

    } catch (error) {

      console.log(error);

      res.status(500).json({
        message:
          "Server Error",
      });

    }
  };

module.exports = {

  loginUser,
  forgotPassword,
resetPassword,
verifyOtp,
register,
};