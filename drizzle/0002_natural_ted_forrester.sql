CREATE TABLE `integracion_pendiente_crm` (
	`id` int AUTO_INCREMENT NOT NULL,
	`id_solicitud` int NOT NULL,
	`sistema_destino` varchar(100) NOT NULL DEFAULT 'CRM_PRINCIPAL',
	`payload_json` text NOT NULL,
	`estado` enum('pendiente','procesado','error') NOT NULL DEFAULT 'pendiente',
	`ultimo_error` text,
	`fecha_creacion` timestamp NOT NULL DEFAULT (now()),
	`fecha_actualizacion` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `integracion_pendiente_crm_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `solicitudes` ADD `email_notificacion_enviado` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `integracion_pendiente_crm` ADD CONSTRAINT `integracion_pendiente_crm_id_solicitud_solicitudes_id_fk` FOREIGN KEY (`id_solicitud`) REFERENCES `solicitudes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_crm_solicitud` ON `integracion_pendiente_crm` (`id_solicitud`);--> statement-breakpoint
CREATE INDEX `idx_crm_estado` ON `integracion_pendiente_crm` (`estado`);