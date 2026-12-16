CREATE TABLE `circles` (
	`person` text NOT NULL,
	`mode` text NOT NULL,
	PRIMARY KEY(`mode`, `person`),
	FOREIGN KEY (`person`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ties` (
	`actor` text NOT NULL,
	`peer` text NOT NULL,
	`mode` text NOT NULL,
	`kind` text NOT NULL,
	`at` integer NOT NULL,
	`seen` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`actor`, `peer`, `mode`),
	FOREIGN KEY (`actor`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`peer`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tie_peer` ON `ties` (`peer`,`mode`,`kind`);