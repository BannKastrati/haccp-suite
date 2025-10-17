using System;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using TaskStatusEnum = HaccpSuite.Core.Enums.TaskStatus;
using ChecklistItemTypeEnum = HaccpSuite.Core.Enums.ChecklistItemType;
using ChecklistRunStatusEnum = HaccpSuite.Core.Enums.ChecklistRunStatus;

namespace HaccpSuite.Infrastructure.Data
{
    public class ApplicationDbContext : IdentityDbContext<AppUser, IdentityRole<int>, int>
    {
        private readonly IUserContext _user;

        public Role CurrentRole { get; private set; }
        public int? CurrentCompanyId { get; private set; }

        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options, IUserContext user)
            : base(options)
        {
            _user = user ?? new UserContext { Role = Role.Admin };
            CurrentRole = _user.Role;
            CurrentCompanyId = _user.CompanyId;
        }

        public DbSet<Hazard> Hazards => Set<Hazard>();
        public DbSet<Company> Companies { get; set; }
        public DbSet<CompanyType> CompanyTypes { get; set; }
        public DbSet<Ccp> Ccps { get; set; }
        public DbSet<TaskTemplate> TaskTemplates => Set<TaskTemplate>();
        public DbSet<ScheduledTask> ScheduledTasks => Set<ScheduledTask>();
        public DbSet<LogEntry> LogEntries => Set<LogEntry>();

        public DbSet<Supplier> Suppliers => Set<Supplier>();
        public DbSet<SupplierItem> SupplierItems => Set<SupplierItem>();
        public DbSet<SupplierDocument> SupplierDocuments => Set<SupplierDocument>();
        public DbSet<InventoryItem> InventoryItems => Set<InventoryItem>();

        // NEW: Checklists
        public DbSet<ChecklistTemplate> ChecklistTemplates => Set<ChecklistTemplate>();
        public DbSet<ChecklistTemplateItem> ChecklistTemplateItems => Set<ChecklistTemplateItem>();
        public DbSet<ChecklistRun> ChecklistRuns => Set<ChecklistRun>();
        public DbSet<ChecklistRunItem> ChecklistRunItems => Set<ChecklistRunItem>();
        public DbSet<Notification> Notifications => Set<Notification>();
        public DbSet<AuditEvent> AuditEvents => Set<AuditEvent>();
        public DbSet<CompanyUser> CompanyUsers { get; set; } = default!;
        public DbSet<VerifierAssignment> VerifierAssignments { get; set; } = default!;




        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            var tsConv = new EnumToStringConverter<TaskStatusEnum>();
            var roleConv = new EnumToStringConverter<Role>();
            var clItemTypeConv = new EnumToStringConverter<ChecklistItemTypeEnum>();
            var clRunStatusConv = new EnumToStringConverter<ChecklistRunStatusEnum>();

            // AppUser
            modelBuilder.Entity<AppUser>(b =>
            {
                b.HasOne(u => u.Company)
                 .WithMany(c => c.Users)         
                 .HasForeignKey(u => u.CompanyId)
                 .OnDelete(DeleteBehavior.Restrict);

                b.HasIndex(u => u.CompanyId);
            });


            // Global filters (tenant isolation)
            modelBuilder.Entity<InventoryItem>().HasQueryFilter(i =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || i.CompanyId == CurrentCompanyId);

            modelBuilder.Entity<AuditEvent>().HasQueryFilter(a =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || a.CompanyId == CurrentCompanyId);

            modelBuilder.Entity<Company>().HasQueryFilter(c =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || c.Id == CurrentCompanyId);

            modelBuilder.Entity<Hazard>().HasQueryFilter(h =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || h.CompanyId == CurrentCompanyId);

            modelBuilder.Entity<Ccp>().HasQueryFilter(c =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || c.CompanyId == CurrentCompanyId);

            modelBuilder.Entity<Supplier>().HasQueryFilter(s =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || s.CompanyId == CurrentCompanyId);

            modelBuilder.Entity<SupplierItem>().HasQueryFilter(i =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || i.CompanyId == CurrentCompanyId);

            modelBuilder.Entity<SupplierDocument>().HasQueryFilter(d =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || d.CompanyId == CurrentCompanyId);

            // Checklists global filters
            modelBuilder.Entity<ChecklistTemplate>().HasQueryFilter(t =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || t.CompanyId == CurrentCompanyId);

            modelBuilder.Entity<ChecklistRun>().HasQueryFilter(r =>
                CurrentRole == Role.Admin || CurrentRole == Role.Verifier || r.CompanyId == CurrentCompanyId);

            // Hazard
            modelBuilder.Entity<Hazard>(b =>
            {
                b.ToTable("Hazards");
                b.HasKey(x => x.Id);
                b.Property(x => x.CompanyId).IsRequired();
                b.HasIndex(x => x.CompanyId);
                b.HasIndex(x => new { x.CompanyId, x.CreatedOn });

                b.HasOne(x => x.Company)
                 .WithMany()
                 .HasForeignKey(x => x.CompanyId)
                 .OnDelete(DeleteBehavior.Restrict);

                b.Property(x => x.Name).HasMaxLength(200).IsRequired();
                b.Property(x => x.Type).HasMaxLength(50).IsRequired();
                b.Property(x => x.Description).HasMaxLength(2000);
                b.Property(x => x.Severity).IsRequired();
                b.Property(x => x.Likelihood).IsRequired();
                b.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
            });

            // CCP
            modelBuilder.Entity<Ccp>(b =>
            {
                b.Property(x => x.CreatedOn).HasDefaultValueSql("GETUTCDATE()");
                b.HasIndex(x => x.CompanyId);
                b.HasIndex(x => new { x.CompanyId, x.CreatedOn });
            });

            // CompanyType seed
            modelBuilder.Entity<CompanyType>().HasData(
                new CompanyType { Id = 1, Name = "Dairy", Description = "Companies involved in milk, cheese, yogurt, and other dairy product production." },
                new CompanyType { Id = 2, Name = "Meat Products", Description = "Companies that handle meat processing, packaging, and distribution." },
                new CompanyType { Id = 3, Name = "Bakery", Description = "Companies producing bread, pastries, cakes, and similar baked goods." },
                new CompanyType { Id = 4, Name = "Frozen Foods", Description = "Companies that produce and package frozen meals, vegetables, etc." },
                new CompanyType { Id = 5, Name = "Beverages", Description = "Companies focused on juice, soft drinks, water, and other beverages." }
            );

            // Company seed
            modelBuilder.Entity<Company>().HasData(
                new Company { Id = 1, Name = "FreshMilk Ltd", Description = "Leading dairy producer", CompanyTypeId = 1 },
                new Company { Id = 2, Name = "MeatPro", Description = "Quality meat processing", CompanyTypeId = 2 }
            );

            modelBuilder.Entity<CompanyUser>(e =>
            {
                e.Property(x => x.FullName).HasMaxLength(200).IsRequired();
                e.Property(x => x.Email).HasMaxLength(256).IsRequired();
                e.Property(x => x.PasswordHash).HasMaxLength(256);

                e.HasIndex(x => new { x.CompanyId, x.Email }).IsUnique();
            });

            // Hazard seed
            modelBuilder.Entity<Hazard>().HasData(
                new Hazard
                {
                    Id = 1,
                    CompanyId = 1,
                    Name = "Fire",
                    Type = "Physical",
                    Description = "Risk of fire in warehouse",
                    Severity = 5,
                    Likelihood = 2,
                    CreatedOn = new DateTime(2025, 06, 15, 0, 0, 0, DateTimeKind.Utc)
                },
                new Hazard
                {
                    Id = 2,
                    CompanyId = 1,
                    Name = "Slippery Floor",
                    Type = "Physical",
                    Description = "Wet floors in production area",
                    Severity = 3,
                    Likelihood = 3,
                    CreatedOn = new DateTime(2025, 07, 12, 0, 0, 0, DateTimeKind.Utc)
                },
                new Hazard
                {
                    Id = 3,
                    CompanyId = 2,
                    Name = "Chemical Exposure",
                    Type = "Chemical",
                    Description = "Unprotected chemical handling",
                    Severity = 4,
                    Likelihood = 2,
                    CreatedOn = new DateTime(2025, 08, 05, 0, 0, 0, DateTimeKind.Utc)
                }
            );

            // CCP seed
            modelBuilder.Entity<Ccp>().HasData(
                new Ccp
                {
                    Id = 1,
                    CompanyId = 1,
                    Name = "Temperature Control",
                    Description = "Ensure storage below 5°C",
                    MonitoringProcedure = "Check temperature every 2 hours",
                    CorrectiveAction = "Discard unsafe food",
                    CriticalLimit = "5°C",
                    HazardId = 1,
                    CreatedOn = new DateTime(2025, 06, 20, 0, 0, 0, DateTimeKind.Utc)
                },
                new Ccp
                {
                    Id = 2,
                    CompanyId = 1,
                    Name = "Spillage Control",
                    Description = "Prevent accidents on wet floors",
                    MonitoringProcedure = "Hourly cleaning checks",
                    CorrectiveAction = "Dry floor immediately",
                    CriticalLimit = "No water on floor",
                    HazardId = 2,
                    CreatedOn = new DateTime(2025, 07, 08, 0, 0, 0, DateTimeKind.Utc)
                }
            );

            // Users seed (Identity rows; passwords/roles set elsewhere)
            modelBuilder.Entity<AppUser>().HasData(
                new AppUser { Id = 1, Email = "admin@demo.local", UserName = "admin@demo.local", DisplayName = "Admin", Role = Role.Admin },
                new AppUser { Id = 2, Email = "verifier@demo.local", UserName = "verifier@demo.local", DisplayName = "Verifier", Role = Role.Verifier },
                new AppUser { Id = 3, Email = "operator@demo.local", UserName = "operator@demo.local", DisplayName = "Operator", Role = Role.Operator }
            );

            // Suppliers
            var supApprovalConv = new EnumToStringConverter<SupplierApprovalStatus>();
            var supDocTypeConv = new EnumToStringConverter<SupplierDocumentType>();
            var supDocStatusConv = new EnumToStringConverter<SupplierDocumentStatus>();

            modelBuilder.Entity<Supplier>(b =>
            {
                b.HasKey(x => x.Id);
                b.HasIndex(x => new { x.CompanyId, x.Name });
                b.Property(x => x.ApprovalStatus).HasConversion(supApprovalConv).HasMaxLength(24);
                b.Property(x => x.CreatedOnUtc).HasDefaultValueSql("GETUTCDATE()");
                b.HasOne(x => x.Company).WithMany().HasForeignKey(x => x.CompanyId).OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<SupplierItem>(b =>
            {
                b.HasKey(x => x.Id);
                b.HasIndex(x => new { x.CompanyId, x.SupplierId });
                b.Property(x => x.CreatedOnUtc).HasDefaultValueSql("GETUTCDATE()");
                b.HasOne(x => x.Supplier).WithMany(s => s.Items).HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<SupplierDocument>(b =>
            {
                b.HasKey(x => x.Id);
                b.HasIndex(x => new { x.CompanyId, x.SupplierId, x.Type, x.Status });
                b.Property(x => x.Type).HasConversion(supDocTypeConv).HasMaxLength(40);
                b.Property(x => x.Status).HasConversion(supDocStatusConv).HasMaxLength(40);
                b.Property(x => x.UploadedAtUtc).HasDefaultValueSql("GETUTCDATE()");
                b.HasOne(x => x.Supplier).WithMany(s => s.Documents).HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Cascade);
            });

            // ScheduledTask
            modelBuilder.Entity<ScheduledTask>(e =>
            {
                e.Property(p => p.Status).HasConversion(tsConv).IsRequired();
                e.Property(p => p.AssignedRole).HasConversion(roleConv).IsRequired();
                e.HasIndex(s => new { s.TaskTemplateId, s.DueAtUtc }).IsUnique();
            });

            // ======================= CHECKLIST =======================

            // Template ↔ Items
            modelBuilder.Entity<ChecklistTemplate>(b =>
            {
                b.HasMany(t => t.Items)
                 .WithOne(i => i.Template)
                 .HasForeignKey(i => i.ChecklistTemplateId)
                 .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<ChecklistTemplateItem>(b =>
            {
                b.HasIndex(i => new { i.ChecklistTemplateId, i.Order });
            });

            // Runs
            modelBuilder.Entity<ChecklistRun>(b =>
            {
                b.Property(r => r.StartedAtUtc).HasDefaultValueSql("GETUTCDATE()");
                b.HasIndex(r => new { r.CompanyId, r.ChecklistTemplateId, r.StartedAtUtc });

                b.HasOne(r => r.Template)
                 .WithMany()
                 .HasForeignKey(r => r.ChecklistTemplateId)
                 .OnDelete(DeleteBehavior.Restrict);
            });

            // Run Items
            modelBuilder.Entity<ChecklistRunItem>(b =>
            {
                b.HasIndex(i => new { i.ChecklistRunId, i.Order });

                b.HasOne(i => i.Run)
                 .WithMany(r => r.Items)
                 .HasForeignKey(i => i.ChecklistRunId)
                 .OnDelete(DeleteBehavior.Cascade);

                b.HasOne(i => i.TemplateItem)
                 .WithMany()
                 .HasForeignKey(i => i.ChecklistTemplateItemId)
                 .OnDelete(DeleteBehavior.Restrict);
            });
            modelBuilder.Entity<InventoryItem>(b =>
            {
                b.HasIndex(x => x.CompanyId);
                b.HasOne(x => x.Company)
                 .WithMany()
                 .HasForeignKey(x => x.CompanyId)
                 .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<Notification>()
             .HasIndex(n => new { n.UserId, n.IsRead });

            modelBuilder.Entity<Notification>()
                .Property(n => n.Title).HasMaxLength(200);

            modelBuilder.Entity<AuditEvent>(b =>
            {
                b.ToTable("AuditEvents");
                b.HasKey(x => x.Id);
                b.Property(x => x.Action).HasMaxLength(128).IsRequired();
                b.Property(x => x.EntityType).HasMaxLength(128).IsRequired();
                b.Property(x => x.UserDisplay).HasMaxLength(128);
                b.Property(x => x.Ip).HasMaxLength(64);

                b.HasIndex(x => x.CompanyId);
                b.HasIndex(x => x.CreatedAtUtc);
                b.HasIndex(x => new { x.EntityType, x.EntityId });
            });

            modelBuilder.Entity<VerifierAssignment>(e =>
            {
                e.ToTable("VerifierAssignments");
                e.HasIndex(x => new { x.VerifierUserId, x.CompanyId }).IsUnique();
            });
        }
    }
}
