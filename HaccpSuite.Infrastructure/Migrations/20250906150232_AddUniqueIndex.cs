using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HaccpSuite.Infrastructure.Migrations
{
    public partial class AddUniqueIndex : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Drop old non-unique index if it exists (safe)
            migrationBuilder.Sql(@"
IF EXISTS (SELECT 1 FROM sys.indexes 
           WHERE name = 'IX_ScheduledTasks_TaskTemplateId' 
             AND object_id = OBJECT_ID('dbo.ScheduledTasks'))
  DROP INDEX [IX_ScheduledTasks_TaskTemplateId] ON [dbo].[ScheduledTasks];
");

            // 1) Re-point logs from duplicate tasks to the survivor (rn = 1)
            migrationBuilder.Sql(@"
;WITH d AS (
  SELECT Id, TaskTemplateId, DueAtUtc,
         ROW_NUMBER() OVER (PARTITION BY TaskTemplateId, DueAtUtc ORDER BY Id) AS rn
  FROM [dbo].[ScheduledTasks]
)
UPDATE l
SET l.ScheduledTaskId = keep.Id
FROM [dbo].[LogEntries] AS l
JOIN d AS dup  ON l.ScheduledTaskId = dup.Id
JOIN d AS keep ON keep.TaskTemplateId = dup.TaskTemplateId
              AND keep.DueAtUtc      = dup.DueAtUtc
              AND keep.rn = 1
WHERE dup.rn > 1;
");

            // 2) Delete the duplicate ScheduledTasks (keep rn = 1)
            migrationBuilder.Sql(@"
;WITH d AS (
  SELECT Id, TaskTemplateId, DueAtUtc,
         ROW_NUMBER() OVER (PARTITION BY TaskTemplateId, DueAtUtc ORDER BY Id) AS rn
  FROM [dbo].[ScheduledTasks]
)
DELETE s
FROM [dbo].[ScheduledTasks] AS s
JOIN d ON d.Id = s.Id
WHERE d.rn > 1;
");

            // 3) Create the UNIQUE index
            migrationBuilder.CreateIndex(
                name: "IX_ScheduledTasks_TaskTemplateId_DueAtUtc",
                table: "ScheduledTasks",
                columns: new[] { "TaskTemplateId", "DueAtUtc" },
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_ScheduledTasks_TaskTemplateId_DueAtUtc",
                table: "ScheduledTasks");

            migrationBuilder.CreateIndex(
                name: "IX_ScheduledTasks_TaskTemplateId",
                table: "ScheduledTasks",
                column: "TaskTemplateId");
        }
    }
}
