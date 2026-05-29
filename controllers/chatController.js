const Groq =
  require("groq-sdk");




const Chat =
  require(
    "../models/Chat"
  );

const groq =
  new Groq({
    apiKey:
      process.env
        .GROQ_API_KEY,
  });

const sendMessage =
  async (req, res) => {
    try {
      const {
        message,
        chatId,
      } = req.body;

      let chat;

      if (chatId) {
        chat =
          await Chat.findOne({
            _id: chatId,
            user:
              req.user._id,
          });
      }

      if (!chat) {
        chat =
          await Chat.create({
            user:
              req.user._id,

            title:
              message.slice(
                0,
                30
              ),

            messages: [],
          });
      }

      const messages =
        [
          ...chat.messages,
        ];

      if (req.file) {
        const base64Image =
          req.file.buffer.toString(
            "base64"
          );

        messages.push({
          role: "user",

          content: [
            {
              type: "text",

              text:
                message ||
                "Describe this image",
            },

            {
              type:
                "image_url",

              image_url:
                {
                  url: `data:${req.file.mimetype};base64,${base64Image}`,
                },
            },
          ],
        });
      } else {
        messages.push({
          role: "user",
          content: message,
        });
      }

   const stream =
  await groq.chat.completions.create(
    {
      model:
        "llama-3.3-70b-versatile",

      messages,

      stream: true,
    }
  );

    res.setHeader(
  "Content-Type",
  "application/json"
);

      let fullReply =
        "";

    for await (const chunk of stream) {
  const content =
    chunk.choices[0]
      ?.delta
      ?.content || "";

  fullReply +=
    content;
}

chat.messages.push({
  role: "user",
  content: message,
});

chat.messages.push({
  role: "assistant",
  content: fullReply,
});

await chat.save();

res.json({
  reply: fullReply,
  chatId: chat._id,
});

chat.messages.push({
  role: "user",
  content: message,
});

chat.messages.push({
  role:
    "assistant",

  content:
    fullReply,
});

await chat.save();

res.end();

      chat.messages.push({
        role: "user",
        content: message,
      });

      chat.messages.push({
        role:
          "assistant",

        content:
          fullReply,
      });

      await chat.save();

      res.end();
    } catch (error) {
      console.log(error);

      res.status(500).end();
    }
  };

const getChats =
  async (req, res) => {
    try {
      const chats =
        await Chat.find({
          user:
            req.user._id,
        }).sort({
          updatedAt:
            -1,
        });

      const formattedChats =
        chats.map(
          (chat) => ({
            _id:
              chat._id,

            title:
              chat.title ||
              "New Chat",

            lastMessage:
              chat.messages[
                chat.messages
                  .length - 1
              ]?.content ||
              "Start chatting...",

            updatedAt:
              chat.updatedAt,
          })
        );

      res.json(
        formattedChats
      );
    } catch (error) {
      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };

const getChat =
  async (req, res) => {
    try {
      const chat =
        await Chat.findOne({
          _id:
            req.params.id,

          user:
            req.user._id,
        });

      res.json(chat);
    } catch (error) {
      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };

const deleteChat =
  async (req, res) => {
    try {
      await Chat.findOneAndDelete(
        {
          _id:
            req.params.id,

          user:
            req.user._id,
        }
      );

      res.json({
        message:
          "Chat deleted",
      });
    } catch (error) {
      res.status(500).json({
        message:
          "Server Error",
      });
    }
  };

module.exports = {
  sendMessage,
  getChats,
  getChat,
  deleteChat,
};