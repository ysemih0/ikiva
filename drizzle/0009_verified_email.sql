CREATE TABLE `account_mail` (
	`owner` text PRIMARY KEY NOT NULL,
	`address_key` text NOT NULL,
	`verified_at` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `credentials`(`owner`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `account_mail_address_key_unique` ON `account_mail` (`address_key`);--> statement-breakpoint
CREATE TABLE `mail_codes` (
	`ticket` text PRIMARY KEY NOT NULL,
	`purpose` text NOT NULL,
	`address_key` text NOT NULL,
	`binding` text NOT NULL,
	`verifier` text NOT NULL,
	`expires` integer NOT NULL,
	`attempts` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `mail_code_expiry` ON `mail_codes` (`expires`);