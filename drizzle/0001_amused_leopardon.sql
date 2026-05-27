CREATE TABLE `idiomas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre_idioma` varchar(100) NOT NULL,
	`codigo_iso` varchar(10),
	`activo` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `idiomas_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_idioma_nombre` UNIQUE(`nombre_idioma`)
);
--> statement-breakpoint
CREATE TABLE `perfil_oferta_idioma` (
	`id` int AUTO_INCREMENT NOT NULL,
	`id_perfil_oferta` int NOT NULL,
	`id_idioma` int NOT NULL,
	`nivel_requerido_idioma` enum('basico','intermedio','avanzado','nativo') NOT NULL DEFAULT 'intermedio',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `perfil_oferta_idioma_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_perfil_idioma_unique` UNIQUE(`id_perfil_oferta`,`id_idioma`)
);
--> statement-breakpoint
CREATE TABLE `perfil_oferta_skill` (
	`id` int AUTO_INCREMENT NOT NULL,
	`id_perfil_oferta` int NOT NULL,
	`id_skill` int NOT NULL,
	`nivel_requerido` enum('basico','medio','avanzado','experto') NOT NULL DEFAULT 'medio',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `perfil_oferta_skill_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_perfil_skill_unique` UNIQUE(`id_perfil_oferta`,`id_skill`)
);
--> statement-breakpoint
CREATE TABLE `perfiles_oferta` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre_perfil` varchar(200) NOT NULL,
	`tipo_rol` enum('Developer','Arquitecto','Ingeniero de Software','Ingeniero DevOps','AI Developer','Data Scientist','Analista') NOT NULL,
	`seniority` enum('Jr','Semi Sr','Sr','Lead') NOT NULL,
	`descripcion_comercial` text,
	`modalidad` enum('remoto','hibrido','presencial') NOT NULL,
	`tipo_contrato` enum('staffing_dedicado','proyecto','outsourcing') NOT NULL DEFAULT 'staffing_dedicado',
	`tarifa_uf_min` decimal(8,2) NOT NULL,
	`tarifa_uf_max` decimal(8,2) NOT NULL,
	`tiempo_onboarding_dias` int NOT NULL DEFAULT 2,
	`industrias_objetivo` text,
	`estado_publicacion` enum('activo','oculto','borrador') NOT NULL DEFAULT 'borrador',
	`external_id` varchar(100),
	`origen_ingesta` varchar(100) DEFAULT 'admin_ui',
	`usuario_modificacion` varchar(200),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `perfiles_oferta_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_perfil_external_id` UNIQUE(`external_id`)
);
--> statement-breakpoint
CREATE TABLE `skills` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nombre_skill` varchar(150) NOT NULL,
	`categoria` enum('backend','frontend','data','cloud','devops','qa','gestion','ia','mobile','seguridad','otro') NOT NULL DEFAULT 'otro',
	`activo` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `skills_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_skill_nombre` UNIQUE(`nombre_skill`)
);
--> statement-breakpoint
CREATE TABLE `solicitud_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`id_solicitud` int NOT NULL,
	`id_perfil_oferta` int NOT NULL,
	`duracion_meses` int NOT NULL DEFAULT 1,
	`tarifa_uf_aplicada` decimal(8,2),
	`descuento_pct` decimal(5,2) DEFAULT '0',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `solicitud_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `solicitudes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`descripcion_proyecto` text,
	`email_contacto` varchar(320),
	`nombre_contacto` varchar(200),
	`empresa` varchar(200),
	`estado` enum('pendiente','en_proceso','confirmada','cancelada') NOT NULL DEFAULT 'pendiente',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `solicitudes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `perfil_oferta_idioma` ADD CONSTRAINT `perfil_oferta_idioma_id_perfil_oferta_perfiles_oferta_id_fk` FOREIGN KEY (`id_perfil_oferta`) REFERENCES `perfiles_oferta`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `perfil_oferta_idioma` ADD CONSTRAINT `perfil_oferta_idioma_id_idioma_idiomas_id_fk` FOREIGN KEY (`id_idioma`) REFERENCES `idiomas`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `perfil_oferta_skill` ADD CONSTRAINT `perfil_oferta_skill_id_perfil_oferta_perfiles_oferta_id_fk` FOREIGN KEY (`id_perfil_oferta`) REFERENCES `perfiles_oferta`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `perfil_oferta_skill` ADD CONSTRAINT `perfil_oferta_skill_id_skill_skills_id_fk` FOREIGN KEY (`id_skill`) REFERENCES `skills`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `solicitud_items` ADD CONSTRAINT `solicitud_items_id_solicitud_solicitudes_id_fk` FOREIGN KEY (`id_solicitud`) REFERENCES `solicitudes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `solicitud_items` ADD CONSTRAINT `solicitud_items_id_perfil_oferta_perfiles_oferta_id_fk` FOREIGN KEY (`id_perfil_oferta`) REFERENCES `perfiles_oferta`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_perfil_idioma_perfil` ON `perfil_oferta_idioma` (`id_perfil_oferta`);--> statement-breakpoint
CREATE INDEX `idx_perfil_skill_perfil` ON `perfil_oferta_skill` (`id_perfil_oferta`);--> statement-breakpoint
CREATE INDEX `idx_perfil_skill_skill` ON `perfil_oferta_skill` (`id_skill`);--> statement-breakpoint
CREATE INDEX `idx_perfil_tipo_rol` ON `perfiles_oferta` (`tipo_rol`);--> statement-breakpoint
CREATE INDEX `idx_perfil_seniority` ON `perfiles_oferta` (`seniority`);--> statement-breakpoint
CREATE INDEX `idx_perfil_modalidad` ON `perfiles_oferta` (`modalidad`);--> statement-breakpoint
CREATE INDEX `idx_perfil_estado` ON `perfiles_oferta` (`estado_publicacion`);--> statement-breakpoint
CREATE INDEX `idx_perfil_tarifa_min` ON `perfiles_oferta` (`tarifa_uf_min`);--> statement-breakpoint
CREATE INDEX `idx_perfil_tarifa_max` ON `perfiles_oferta` (`tarifa_uf_max`);--> statement-breakpoint
CREATE INDEX `idx_skill_categoria` ON `skills` (`categoria`);--> statement-breakpoint
CREATE INDEX `idx_solicitud_item_solicitud` ON `solicitud_items` (`id_solicitud`);--> statement-breakpoint
CREATE INDEX `idx_solicitud_item_perfil` ON `solicitud_items` (`id_perfil_oferta`);--> statement-breakpoint
CREATE INDEX `idx_solicitud_estado` ON `solicitudes` (`estado`);