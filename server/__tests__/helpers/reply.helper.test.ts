import type { FastifyReply } from "fastify";

import { replyHelper } from "@/helpers/reply.helper";

interface FakeReply {
  code: jest.Mock;
  send: jest.Mock;
}

const fakeReply = (): FakeReply => {
  const reply: FakeReply = { code: jest.fn(), send: jest.fn() };
  reply.code.mockReturnValue(reply);
  reply.send.mockReturnValue(reply);
  return reply;
};

describe("replyHelper", () => {
  it("sendFailure responde el HTTP del código con solo los campos presentes", () => {
    const reply = fakeReply();

    replyHelper.sendFailure(reply as unknown as FastifyReply, {
      ok: false,
      code: "emailNotConfirmed",
      email: "ana@mail.com",
    });

    expect(reply.code).toHaveBeenCalledWith(403);
    expect(reply.send).toHaveBeenCalledWith({ code: "emailNotConfirmed", email: "ana@mail.com" });
  });

  it("sendFailure incluye fields en invalidFields", () => {
    const reply = fakeReply();

    replyHelper.sendFailure(reply as unknown as FastifyReply, {
      ok: false,
      code: "invalidFields",
      fields: { email: "emailInvalid" },
    });

    expect(reply.code).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({
      code: "invalidFields",
      fields: { email: "emailInvalid" },
    });
  });

  it("sendInvalidPayload responde 400 invalidPayload", () => {
    const reply = fakeReply();

    replyHelper.sendInvalidPayload(reply as unknown as FastifyReply);

    expect(reply.code).toHaveBeenCalledWith(400);
    expect(reply.send).toHaveBeenCalledWith({ code: "invalidPayload" });
  });
});
