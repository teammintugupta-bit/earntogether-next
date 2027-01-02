import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { users, pointsLedger, loginAttempts } from "@/db/schema";
import { eq, and, gt } from "drizzle-orm";
import { getSettingNumber } from "@/lib/settings";
import { shouldLockOut, LOGIN_LOCKOUT_WINDOW_MS } from "@/lib/rate-limit";

class LockedOut extends CredentialsSignin {
  code = "locked";
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      name: "Phone & Password",
      credentials: {
        phone: { label: "Phone", type: "text" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const phone = String(credentials?.phone ?? "").trim();
        const password = String(credentials?.password ?? "");
        if (!phone || !password) return null;

        const windowStart = new Date(Date.now() - LOGIN_LOCKOUT_WINDOW_MS);
        const recentFailures = await db
          .select({ createdAt: loginAttempts.createdAt })
          .from(loginAttempts)
          .where(and(eq(loginAttempts.phone, phone), eq(loginAttempts.success, 0), gt(loginAttempts.createdAt, windowStart)));

        if (shouldLockOut(recentFailures.map((r) => r.createdAt))) {
          throw new LockedOut();
        }

        const [user] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
        const valid = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;

        if (!valid) {
          await db.insert(loginAttempts).values({ phone, success: 0 });
          return null;
        }

        await db.insert(loginAttempts).values({ phone, success: 1 });
        return { id: String(user!.id), name: user!.name, phone: user!.phone };
      },
    }),
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "google") return true;

      const email = user.email?.toLowerCase();
      if (!email) return false;

      const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (existing) {
        user.id = String(existing.id);
        return true;
      }

      const referralCode = nanoid(8).toLowerCase();
      const [inserted] = await db.insert(users).values({
        name: user.name ?? "Earner",
        email,
        referralCode,
      });
      const signupBonus = await getSettingNumber("signup_bonus");
      await db.insert(pointsLedger).values({
        userId: inserted.insertId,
        change: signupBonus,
        reason: "Welcome bonus",
      });
      user.id = String(inserted.insertId);
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.userId = (user as { id: string }).id;
        token.phone = (user as { phone?: string }).phone;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.userId as string;
        (session.user as { phone?: string }).phone = token.phone as string | undefined;
      }
      return session;
    },
  },
});
