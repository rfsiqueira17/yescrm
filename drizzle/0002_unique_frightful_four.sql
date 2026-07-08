CREATE TABLE `leadHistory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`leadId` int NOT NULL,
	`franchiseId` int NOT NULL,
	`fromListId` int,
	`toListId` int NOT NULL,
	`action` varchar(50) NOT NULL,
	`changedFields` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `leadHistory_id` PRIMARY KEY(`id`)
);
