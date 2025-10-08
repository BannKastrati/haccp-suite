using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Auth
{
    public interface IUserContext
    {
        int? UserId { get; }
        Role Role { get; }
        bool IsAdmin { get; }
        bool IsVerifier { get; }
        bool IsOperator { get; }
        int? CompanyId { get; }
    }

    public sealed class UserContext : IUserContext
    {
        public int? UserId { get; init; }
        public Role Role { get; init; } = Role.Admin; // dev-friendly default
        public int? CompanyId { get; init; }

        public bool IsAdmin => Role == Role.Admin;
        public bool IsVerifier => Role == Role.Verifier;
        public bool IsOperator => Role == Role.Operator;
    }
}
