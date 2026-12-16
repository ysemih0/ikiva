CREATE TABLE `erasures` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`at` integer NOT NULL,
	`reason` text NOT NULL,
	`count` integer NOT NULL,
	`owner` text
);
--> statement-breakpoint
CREATE INDEX `erasure_at` ON `erasures` (`at`);--> statement-breakpoint
CREATE TABLE `requests` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`kind` text NOT NULL,
	`body` text NOT NULL,
	`at` integer NOT NULL,
	`state` text NOT NULL,
	`answer` text DEFAULT '' NOT NULL,
	`closed` integer
);
--> statement-breakpoint
CREATE INDEX `request_owner` ON `requests` (`owner`);--> statement-breakpoint
CREATE INDEX `request_queue` ON `requests` (`state`,`at`);--> statement-breakpoint
-- KVKK m.6: eski birleşik izin özel nitelikli veri için ayrı açık rıza sayılmaz. Ayrı rızası olmayan profillerde
-- aranan cinsiyet (seek) ve ilişki modeli cevabı (2-3) silinir; kullanıcı yeni rızayla yeniden ekleyebilir.
INSERT INTO `erasures` (`at`, `reason`, `count`)
SELECT CAST(strftime('%s','now') AS INTEGER) * 1000, 'special-migration', (SELECT count(*) FROM `people` WHERE json_extract(`data`, '$.special') IS NULL AND (json_array_length(`data`, '$.seek') > 0 OR json_type(`data`, '$.answers."2-3"') IS NOT NULL))
WHERE (SELECT count(*) FROM `people` WHERE json_extract(`data`, '$.special') IS NULL AND (json_array_length(`data`, '$.seek') > 0 OR json_type(`data`, '$.answers."2-3"') IS NOT NULL)) > 0;
--> statement-breakpoint
UPDATE `people` SET `data` = json_set(json_remove(`data`, '$.answers."2-3"'), '$.seek', json('[]'), '$.specialCleared', CAST(strftime('%s','now') AS INTEGER) * 1000), `rev` = `rev` + 1
WHERE json_extract(`data`, '$.special') IS NULL AND (json_array_length(`data`, '$.seek') > 0 OR json_type(`data`, '$.answers."2-3"') IS NOT NULL);
