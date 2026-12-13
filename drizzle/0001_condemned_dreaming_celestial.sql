CREATE TABLE `exposures` (
	`actor` text NOT NULL,
	`peer` text NOT NULL,
	`day` integer NOT NULL,
	`version` text NOT NULL,
	`position` integer NOT NULL,
	`indexScore` integer,
	`coverage` integer NOT NULL,
	`model` text NOT NULL,
	PRIMARY KEY(`actor`, `peer`, `day`),
	FOREIGN KEY (`actor`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`peer`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `exposed_peer` ON `exposures` (`peer`);