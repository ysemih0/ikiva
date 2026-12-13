CREATE TABLE `credentials` (
	`owner` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`verifier` text NOT NULL,
	`version` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `people`(`owner`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `credentials_username_unique` ON `credentials` (`username`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`digest` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`owner`) REFERENCES `credentials`(`owner`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `session_owner` ON `sessions` (`owner`);--> statement-breakpoint
CREATE INDEX `session_expiry` ON `sessions` (`expires`);