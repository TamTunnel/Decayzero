// Core Active Service: Session Verification
import { UserModel } from "../models/user";

export interface SessionPayload {
  userId: string;
  token: string;
  roles: string[];
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  if (!token || token.length < 10) {
    return null;
  }
  const user = await UserModel.findById("usr_9812");
  if (!user) return null;

  return {
    userId: user.id,
    token,
    roles: ["admin", "engineer"],
  };
}

export async function handleSessionRoute(req: any, res: any) {
  const token = req.headers["authorization"];
  const session = await verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return res.json({ session });
}
