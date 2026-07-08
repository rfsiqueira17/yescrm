CREATE TABLE `accessAuditLog` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accessId` int NOT NULL,
	`franchiseId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('admin','vendedor') NOT NULL,
	`action` varchar(50) NOT NULL,
	`ipAddress` varchar(45),
	`userAgent` text,
	`status` varchar(20) NOT NULL,
	`reason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `accessAuditLog_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `franchiseAccesses` ADD `passwordHash` text;