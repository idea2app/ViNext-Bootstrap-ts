CREATE TABLE "oauth_clients" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"redirectUris" text[] NOT NULL,
	"createdAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_codes" (
	"hash" text PRIMARY KEY NOT NULL,
	"clientId" text NOT NULL,
	"username" text NOT NULL,
	"resource" text NOT NULL,
	"redirectUri" text NOT NULL,
	"challenge" text NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oauth_tokens" (
	"accessHash" text PRIMARY KEY NOT NULL,
	"refreshHash" text,
	"clientId" text NOT NULL,
	"username" text NOT NULL,
	"resource" text NOT NULL,
	"accessExpiresAt" timestamp with time zone NOT NULL,
	"refreshExpiresAt" timestamp with time zone,
	CONSTRAINT "oauth_tokens_refreshHash_unique" UNIQUE("refreshHash")
);
--> statement-breakpoint
ALTER TABLE "oauth_codes" ADD CONSTRAINT "oauth_codes_clientId_oauth_clients_id_fk" FOREIGN KEY ("clientId") REFERENCES "public"."oauth_clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_codes" ADD CONSTRAINT "oauth_codes_username_auth_users_username_fk" FOREIGN KEY ("username") REFERENCES "public"."auth_users"("username") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_tokens" ADD CONSTRAINT "oauth_tokens_clientId_oauth_clients_id_fk" FOREIGN KEY ("clientId") REFERENCES "public"."oauth_clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oauth_tokens" ADD CONSTRAINT "oauth_tokens_username_auth_users_username_fk" FOREIGN KEY ("username") REFERENCES "public"."auth_users"("username") ON DELETE no action ON UPDATE no action;