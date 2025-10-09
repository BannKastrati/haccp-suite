using System.Reflection;
using System.Text;
using System.Text.Json.Serialization;
using System.Security.Claims;
using System.IO;
using System.Linq;

using FluentValidation;
using FluentValidation.AspNetCore;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Entities;          // AppUser, Company
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;

using HaccpSuite.Infrastructure.Data;
using HaccpSuite.Infrastructure.Mapping;
using HaccpSuite.Infrastructure.Repositories;
using HaccpSuite.Infrastructure.Services;
using HaccpSuite.Infrastructure.Files;   // IFileStorage, DiskFileStorage

var builder = WebApplication.CreateBuilder(args);

// ---------- CORS ----------
const string MyAllowSpecificOrigins = "_myAllowSpecificOrigins";
builder.Services.AddCors(options =>
{
    options.AddPolicy(MyAllowSpecificOrigins, policy =>
     policy.WithOrigins(
         "http://localhost:5173",
         "http://localhost:5176",
         "http://localhost:5177",
         "http://localhost:5178",
         "http://localhost:5179",  
         "https://localhost:5173",
         "https://localhost:5176",
         "https://localhost:5177",
         "https://localhost:5178",
         "https://localhost:5179"   
     )
     .AllowAnyHeader()
     .AllowAnyMethod()
     .AllowCredentials()
 );

});


// ---------- DbContext ----------
var connStr = builder.Configuration.GetConnectionString("DefaultConnection")
              ?? builder.Configuration["ConnectionStrings:DefaultConnection"];

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    options.UseSqlServer(connStr);
    // NOTE: Në EF Core 8 nuk përdorim RelationalEventId.PendingModelChangesWarning (është EF9-only)
});

// ---------- Identity ----------
builder.Services
    .AddIdentityCore<AppUser>(o =>
    {
        o.User.RequireUniqueEmail = true;
        o.Password.RequiredLength = 6;
        o.SignIn.RequireConfirmedAccount = false;
    })
    .AddRoles<IdentityRole<int>>()
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddSignInManager(); // (.AddDefaultTokenProviders() opsionale nëse do reset token flows)

// ---------- JWT Auth ----------
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        var cfg = builder.Configuration;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = cfg["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = cfg["Jwt:Audience"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(cfg["Jwt:Key"]!)),
            ValidateLifetime = true
        };
    });

// ---------- Controllers + JSON ----------
builder.Services
    .AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
        o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
        o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

// ---------- FluentValidation ----------
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddValidatorsFromAssemblyContaining<HaccpSuite.Core.DTOs.CompanyDto>();

// ---------- AutoMapper ----------
builder.Services.AddAutoMapper(typeof(MappingProfile).Assembly);

// ---------- DI: Repositories & Services ----------
builder.Services.AddScoped<ICompanyRepository, CompanyRepository>();
builder.Services.AddScoped<ICompanyService, CompanyService>();

builder.Services.AddScoped<IHazardRepository, HazardRepository>();
builder.Services.AddScoped<IHazardService, HazardService>();

builder.Services.AddScoped<ICcpService, CcpService>();
builder.Services.AddScoped<ITaskTemplateService, TaskTemplateService>();
builder.Services.AddScoped<ITaskSchedulerService, TaskSchedulerService>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IUserAdminService, UserAdminService>();
builder.Services.AddScoped<ISupplierRepository, SupplierRepository>();
builder.Services.AddScoped<ISupplierService, SupplierService>();
builder.Services.AddScoped<ISupplierDocumentRepository, SupplierDocumentRepository>();
builder.Services.AddScoped<ISupplierDocumentService, SupplierDocumentService>();
builder.Services.AddScoped<IInventoryRepository, InventoryRepository>();
builder.Services.AddScoped<IInventoryService, InventoryService>();
builder.Services.AddScoped<IChecklistTemplateRepository, ChecklistTemplateRepository>();
builder.Services.AddScoped<IChecklistTemplateService, ChecklistTemplateService>();
builder.Services.AddScoped<IChecklistRunRepository, ChecklistRunRepository>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IAuditService, AuditService>();
builder.Services.AddSingleton<TimeProvider>(TimeProvider.System);

// ---------- Files (local storage) ----------
builder.Services.AddSingleton<IFileStorage, DiskFileStorage>();

// ---------- AuthZ ----------
builder.Services.AddAuthorization(options =>
{
    // Any endpoint without [AllowAnonymous] requires a logged-in user
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});

builder.Services.AddHttpContextAccessor();

builder.Services.AddScoped<IUserContext>(sp =>
{
    var http = sp.GetRequiredService<IHttpContextAccessor>();
    var ctx = http.HttpContext;
    var user = ctx?.User;

    // ---- Role ----
    var role = Role.Admin; // default dev-friendly
    var roleClaim = user?.FindFirst(ClaimTypes.Role)?.Value ?? user?.FindFirst("role")?.Value;
    if (!string.IsNullOrWhiteSpace(roleClaim))
    {
        if (Enum.TryParse<Role>(roleClaim, true, out var parsed)) role = parsed;
        else if (int.TryParse(roleClaim, out var num) && Enum.IsDefined(typeof(Role), num)) role = (Role)num;
    }
    else
    {
        var level = user?.FindFirst("role_level")?.Value;
        if (int.TryParse(level, out var lvl) && Enum.IsDefined(typeof(Role), lvl)) role = (Role)lvl;
    }

    // ---- CompanyId (opsionale) ----
    int? companyId = null;
    var cid = user?.FindFirst("cid")?.Value ?? user?.FindFirst("company_id")?.Value;
    if (int.TryParse(cid, out var parsedCid)) companyId = parsedCid;

    // ---- UserId ----
    int? userId = null;
    var idClaim = user?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                  ?? user?.FindFirst("sub")?.Value
                  ?? user?.FindFirst("userId")?.Value;

    if (int.TryParse(idClaim, out var uid)) userId = uid;

    // dev overrides: header ose query ?devUserId=4
    var devHeader = ctx?.Request?.Headers["X-Dev-UserId"].FirstOrDefault();
    var devQuery = ctx?.Request?.Query["devUserId"].FirstOrDefault();
    if (!userId.HasValue && int.TryParse(devHeader ?? devQuery, out var devUid))
        userId = devUid;

    return new UserContext
    {
        Role = role,
        CompanyId = companyId,
        UserId = userId
    };
});

// ---------- Swagger/OpenAPI ----------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "HaccpSuite.API", Version = "v1" });

    var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
    if (File.Exists(xmlPath))
        c.IncludeXmlComments(xmlPath);

    c.CustomSchemaIds(t => t.FullName);

    // 🔐 JWT Bearer support (shows the "Authorize" padlock)
    var scheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Enter: Bearer {your JWT}",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
    };
    c.AddSecurityDefinition("Bearer", scheme);
    c.AddSecurityRequirement(new OpenApiSecurityRequirement { { scheme, Array.Empty<string>() } });
});

var app = builder.Build();

// ---------- Pipeline ----------
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "HaccpSuite.API v1");
    });
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseStaticFiles();
app.UseCors(MyAllowSpecificOrigins);
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// ---- Seed Identity roles + users + company (DEV ONLY) ----
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var sp = scope.ServiceProvider;

    var roleMgr = sp.GetRequiredService<RoleManager<IdentityRole<int>>>();
    var userMgr = sp.GetRequiredService<UserManager<AppUser>>();
    var db = sp.GetRequiredService<ApplicationDbContext>();

    // 1) Siguro rolet (edhe "CompanyAdmin" si Identity role – nuk prish punë edhe nëse enum-i yt s’e ka ende)
    string[] roles = { "Admin", "CompanyAdmin", "Verifier", "Operator" };
    foreach (var r in roles)
        if (!await roleMgr.RoleExistsAsync(r))
            await roleMgr.CreateAsync(new IdentityRole<int>(r));

    // 2) Krijo/gjej CompanyType minimal dhe kompaninë e testit
    //    (FK i detyrueshëm: Company.CompanyTypeId)
    var ct = await db.CompanyTypes.FirstOrDefaultAsync();
    if (ct is null)
    {
        ct = new CompanyType { Name = "General" };   // përdor emrin që bën sens për ty
        db.CompanyTypes.Add(ct);
        await db.SaveChangesAsync();
    }

    var demoCo = await db.Companies.FirstOrDefaultAsync(c => c.Name == "Demo Co");
    if (demoCo is null)
    {
        demoCo = new Company
        {
            Name = "Demo Co",
            Description = "Dev seed",
            CompanyTypeId = ct.Id      // ⬅️ vendos FK këtu
        };
        db.Companies.Add(demoCo);
        await db.SaveChangesAsync();
    }


    // 3) Helper për të krijuar/normalizuar/role + (re)set fjalëkalimin (DEV)
    static async Task<AppUser> EnsureUserWithRoleAsync(
        UserManager<AppUser> userMgr,
        string email,
        string displayName,
        string roleName,         // "Admin", "CompanyAdmin", "Verifier", "Operator"
        string password,
        int? companyId = null)
    {
        var u = await userMgr.FindByEmailAsync(email);
        if (u is null)
        {
            u = new AppUser
            {
                UserName = email,
                Email = email,
                EmailConfirmed = true,
                DisplayName = displayName,
                CompanyId = companyId
            };

            // vendos AppUser.Role nëse ekziston në enum; përndryshe lë default (Operator)
            if (Enum.TryParse<Role>(roleName, true, out var parsedRole))
                u.Role = parsedRole;

            var createRes = await userMgr.CreateAsync(u);
            if (!createRes.Succeeded)
                throw new Exception("Create user failed: " +
                    string.Join("; ", createRes.Errors.Select(e => e.Description)));
        }
        else
        {
            u.DisplayName = displayName;
            u.CompanyId = companyId ?? u.CompanyId;

            // rifresko enum-in nëse ekziston
            if (Enum.TryParse<Role>(roleName, true, out var parsedRole))
                u.Role = parsedRole;

            await userMgr.UpdateAsync(u);
        }

        // Jep rolin Identity
        if (!await userMgr.IsInRoleAsync(u, roleName))
            await userMgr.AddToRoleAsync(u, roleName);

        // Dev-only: pa token providers — hiqe password-in ekzistues (nëse ka) dhe vendose të riun
        var hasPassword = await userMgr.HasPasswordAsync(u);
        if (hasPassword)
        {
            var removed = await userMgr.RemovePasswordAsync(u);
            if (!removed.Succeeded)
                throw new Exception("Remove password failed: " +
                    string.Join("; ", removed.Errors.Select(e => e.Description)));
        }
        var setPwd = await userMgr.AddPasswordAsync(u, password);
        if (!setPwd.Succeeded)
            throw new Exception("Set password failed: " +
                string.Join("; ", setPwd.Errors.Select(e => e.Description)));

        // normalizo emrat
        u.NormalizedEmail = u.Email?.ToUpperInvariant();
        u.NormalizedUserName = u.UserName?.ToUpperInvariant();
        await userMgr.UpdateAsync(u);

        return u;
    }

    // 4) Seed user-at e dev-it
    await EnsureUserWithRoleAsync(
        userMgr,
        email: "admin@demo.local",
        displayName: "Admin",
        roleName: "Admin",
        password: "Admin!123"
    // companyId: nuk ka nevojë për Admin global
    );

    await EnsureUserWithRoleAsync(
        userMgr,
        email: "company.admin@demo.local",
        displayName: "Demo Company Admin",
        roleName: "CompanyAdmin",
        password: "Passw0rd!",
        companyId: demoCo.Id
    );

    await EnsureUserWithRoleAsync(
        userMgr,
        email: "verifier@demo.local",
        displayName: "Verifier (Demo Co)",
        roleName: "Verifier",
        password: "Passw0rd!",
        companyId: demoCo.Id
    );

    await EnsureUserWithRoleAsync(
        userMgr,
        email: "operator@demo.local",
        displayName: "Operator (Demo Co)",
        roleName: "Operator",
        password: "Passw0rd!",
        companyId: demoCo.Id
    );
}
// ---- /seed ----

app.Run();
