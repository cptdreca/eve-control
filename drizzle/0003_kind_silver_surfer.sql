CREATE TABLE `character_fits` (
	`character_id` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`payload` text NOT NULL,
	PRIMARY KEY(`character_id`, `id`)
);
