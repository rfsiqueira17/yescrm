CREATE TABLE `franchiseAccesses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`franchiseId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('admin','vendedor') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `franchiseAccesses_id` PRIMARY KEY(`id`)
);
