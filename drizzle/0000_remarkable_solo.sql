CREATE TABLE `actions` (
	`actor` text NOT NULL,
	`peer` text NOT NULL,
	`kind` text NOT NULL,
	`at` integer NOT NULL,
	`seen` integer NOT NULL,
	PRIMARY KEY(`actor`, `peer`),
	FOREIGN KEY (`actor`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`peer`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `received` ON `actions` (`peer`,`kind`);--> statement-breakpoint
CREATE TABLE `chat` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sender` text NOT NULL,
	`recipient` text NOT NULL,
	`body` text NOT NULL,
	`at` integer NOT NULL,
	FOREIGN KEY (`sender`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `thread` ON `chat` (`recipient`,`sender`,`id`);--> statement-breakpoint
CREATE TABLE `limits` (
	`key` text PRIMARY KEY NOT NULL,
	`hits` integer NOT NULL,
	`until` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `expiry` ON `limits` (`until`);--> statement-breakpoint
CREATE TABLE `links` (
	`token` text PRIMARY KEY NOT NULL,
	`host` text NOT NULL,
	`guest` text,
	`expires` integer NOT NULL,
	`confirmed` integer NOT NULL,
	FOREIGN KEY (`host`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`guest`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `host` ON `links` (`host`);--> statement-breakpoint
CREATE INDEX `guest` ON `links` (`guest`);--> statement-breakpoint
CREATE TABLE `outcomes` (
	`actor` text NOT NULL,
	`peer` text NOT NULL,
	`stage` text NOT NULL,
	`at` integer NOT NULL,
	`data` text NOT NULL,
	PRIMARY KEY(`actor`, `peer`, `stage`),
	FOREIGN KEY (`actor`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`peer`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`created` integer NOT NULL,
	`active` integer NOT NULL,
	`hidden` integer NOT NULL,
	`rev` integer NOT NULL,
	`data` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `people_owner_unique` ON `people` (`owner`);--> statement-breakpoint
CREATE INDEX `pool` ON `people` (`active`,`hidden`,`id`);--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`peer` text NOT NULL,
	`reason` text NOT NULL,
	`at` integer NOT NULL,
	`state` text NOT NULL,
	FOREIGN KEY (`actor`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`peer`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `queue` ON `reports` (`state`,`at`);