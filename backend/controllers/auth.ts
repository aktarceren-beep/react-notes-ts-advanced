import { Context } from "npm:hono";
import { create, getNumericDate } from "https://deno.land/x/djwt@v2.9.1/mod.ts";
import * as bcrypt from "https://deno.land/x/bcrypt@v0.4.1/mod.ts";
import { eq } from "npm:drizzle-orm";
import { orm } from "../db/drizzle.ts";
import { users } from "../db/schema.ts";
import { blacklist } from "../services/blacklist.ts";

const key = await crypto.subtle.generateKey(
  { name: "HMAC", hash: "SHA-512" },
  true,
  ["sign", "verify"],
);

export const register = async (c: Context) => {
  try {
    const { username, password } = await c.req.json();
    if (!username || !password) return c.json({ message: "Eksik bilgi" }, 400);

    const existing = await orm.select().from(users).where(eq(users.username, username)).get();
    if (existing) return c.json({ message: "Kullanıcı adı dolu!" }, 400);

    const salt = await bcrypt.genSalt(8);
    const hashedPassword = await bcrypt.hash(password, salt);

    await orm.insert(users).values({ username, password: hashedPassword }).run();
    return c.json({ message: "Kayıt başarılı!" }, 201);
  } catch (e) {
    return c.json({ message: "Kayıt hatası" }, 500);
  }
};

export const login = async (c: Context) => {
  try {
    const { username, password } = await c.req.json();
    const user = await orm.select().from(users).where(eq(users.username, username)).get();
    
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return c.json({ message: "Hatalı giriş!" }, 401);
    }

    const jwt = await create(
      { alg: "HS512", typ: "JWT" },
      { sub: String(user.id), username: user.username, exp: getNumericDate(60 * 60) }, 
      key
    );

    return c.json({ accessToken: jwt, message: "Giriş Başarılı!" });
  } catch (error) {
    return c.json({ message: "Giriş hatası!" }, 400);
  }
};

export const logout = async (c: Context) => {
  const authHeader = c.req.header("Authorization");
  if (authHeader) {
    const token = authHeader.split(" ")[1];
    blacklist.add(token);
  }
  return c.json({ message: "Çıkış yapıldı." });
};