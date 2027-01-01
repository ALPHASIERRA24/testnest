-- DropIndex
DROP INDEX "CommentVote_commentId_userId_key";

-- DropIndex
DROP INDEX "ConfidentialityAcceptance_ideaId_userId_key";

-- DropIndex
DROP INDEX "IdeaView_ideaId_userId_key";

-- DropIndex
DROP INDEX "Reaction_ideaId_userId_versionNumber_key";

-- DropIndex
DROP INDEX "Review_ideaId_testerId_versionNumber_key";

-- DropIndex
DROP INDEX "TestParticipation_ideaId_testerId_versionNumber_key";

-- AlterTable
ALTER TABLE "CheckIn" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Comment" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "CommentVote" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ConfidentialityAcceptance" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Idea" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "IdeaView" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Reaction" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TestParticipation" ADD COLUMN     "demoSessionId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "isDemoContent" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isDemo" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "CheckIn_isDemoContent_demoSessionId_idx" ON "CheckIn"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE INDEX "Comment_isDemoContent_demoSessionId_idx" ON "Comment"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE INDEX "CommentVote_isDemoContent_demoSessionId_idx" ON "CommentVote"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "CommentVote_commentId_userId_demoSessionId_key" ON "CommentVote"("commentId", "userId", "demoSessionId");

-- CreateIndex
CREATE INDEX "ConfidentialityAcceptance_isDemoContent_demoSessionId_idx" ON "ConfidentialityAcceptance"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "ConfidentialityAcceptance_ideaId_userId_demoSessionId_key" ON "ConfidentialityAcceptance"("ideaId", "userId", "demoSessionId");

-- CreateIndex
CREATE INDEX "Idea_isDemoContent_demoSessionId_idx" ON "Idea"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE INDEX "IdeaView_isDemoContent_demoSessionId_idx" ON "IdeaView"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "IdeaView_ideaId_userId_demoSessionId_key" ON "IdeaView"("ideaId", "userId", "demoSessionId");

-- CreateIndex
CREATE INDEX "Notification_isDemoContent_demoSessionId_idx" ON "Notification"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE INDEX "Reaction_isDemoContent_demoSessionId_idx" ON "Reaction"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Reaction_ideaId_userId_versionNumber_demoSessionId_key" ON "Reaction"("ideaId", "userId", "versionNumber", "demoSessionId");

-- CreateIndex
CREATE INDEX "Review_isDemoContent_demoSessionId_idx" ON "Review"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Review_ideaId_testerId_versionNumber_demoSessionId_key" ON "Review"("ideaId", "testerId", "versionNumber", "demoSessionId");

-- CreateIndex
CREATE INDEX "TestParticipation_isDemoContent_demoSessionId_idx" ON "TestParticipation"("isDemoContent", "demoSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "TestParticipation_ideaId_testerId_versionNumber_demoSession_key" ON "TestParticipation"("ideaId", "testerId", "versionNumber", "demoSessionId");
