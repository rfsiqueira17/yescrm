CREATE TABLE `vendorGoals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`franchiseId` int NOT NULL,
	`accessId` int NOT NULL,
	`month` int NOT NULL,
	`year` int NOT NULL,
	`targetLeads` int NOT NULL DEFAULT 0,
	`targetConversions` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `vendorGoals_id` PRIMARY KEY(`id`)
);
