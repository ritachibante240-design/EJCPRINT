-- Autenticação de dois fatores (MFA/TOTP) para contas de administrador.
ALTER TABLE `User`
  ADD COLUMN `mfaEnabled` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `mfaSecret` VARCHAR(191) NULL,
  ADD COLUMN `mfaPendingSecret` VARCHAR(191) NULL,
  ADD COLUMN `mfaRecoveryCodes` TEXT NULL;
