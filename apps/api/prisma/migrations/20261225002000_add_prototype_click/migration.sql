-- Track when a tester clicked an idea's prototype link before submitting a structured review.
ALTER TABLE "IdeaView" ADD COLUMN "prototypeClickedAt" TIMESTAMP(3);
