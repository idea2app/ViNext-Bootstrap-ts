CREATE TABLE "auth_attempts" (
	"username" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_users" (
	"id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"passwordHash" text NOT NULL,
	"passwordSalt" text NOT NULL,
	CONSTRAINT "auth_users_username_unique" UNIQUE("username")
);
