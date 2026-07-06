import jwt from "jsonwebtoken";

import { InvalidTokenError } from "../../application/errors/InvalidTokenError.js";
import type { AuthTokenPayload, TokenService } from "../../application/services/TokenService.js";

const DEFAULT_SECRET = "dev-secret-change-me";
const DEFAULT_EXPIRES_IN = "1d";

export class JwtTokenService implements TokenService {
  private readonly secret: string;
  private readonly expiresIn: string;

  constructor(
    secret: string = process.env.JWT_SECRET ?? DEFAULT_SECRET,
    expiresIn: string = process.env.JWT_EXPIRES_IN ?? DEFAULT_EXPIRES_IN
  ) {
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  public async sign(payload: AuthTokenPayload): Promise<string> {
    return jwt.sign({ userId: payload.userId }, this.secret, {
      expiresIn: this.expiresIn
    } as jwt.SignOptions);
  }

  public async verify(token: string): Promise<AuthTokenPayload> {
    try {
      const decoded = jwt.verify(token, this.secret);

      if (typeof decoded === "string" || typeof decoded.userId !== "string") {
        throw new InvalidTokenError();
      }

      return { userId: decoded.userId };
    } catch (error) {
      if (error instanceof InvalidTokenError) {
        throw error;
      }

      throw new InvalidTokenError();
    }
  }
}
